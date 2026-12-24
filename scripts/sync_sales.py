"""Trae las ventas de la API del TPV y las guarda en la base de datos propia.

  GET /tabs?startDate=X&endDate=Y   ids de las comandas del período
  GET /tabs/{id}                    detalle de cada una, con sus tickets
"""

import logging
import sqlite3
import time
from datetime import date, datetime, timedelta, timezone

import requests

log = logging.getLogger(__name__)

PAGE_SIZE = 100
CHUNK_DAYS = 7   # con rangos largos la API real tarda demasiado y corta
REVIEW_DAYS = 3  # se repasan los últimos días por si se anuló algún ticket
ATTEMPTS = 4


class SyncError(Exception):
    pass


class PosClient:
    def __init__(self, base_url: str, token: str, wait: float = 5):
        self.base_url = base_url
        self.wait = wait
        self.session = requests.Session()
        self.session.headers["Authorization"] = f"Bearer {token}"

    def get(self, path: str, **params):
        """GET que reintenta los fallos pasajeros. Si no hay manera, lanza SyncError.

        Nunca se salta datos en silencio: un hueco en las ventas no se nota
        hasta que las cuentas del mes no cuadran.
        """
        for attempt in range(1, ATTEMPTS + 1):
            try:
                response = self.session.get(self.base_url + path, params=params, timeout=30)
            except (requests.ConnectionError, requests.Timeout) as error:
                reason = type(error).__name__
            else:
                if response.ok:
                    return response.json()
                if response.status_code in (401, 403):
                    raise SyncError("El TPV rechaza el token. Puede haber caducado o cambiado.")
                if response.status_code != 429 and response.status_code < 500:
                    raise SyncError(f"El TPV responde {response.status_code} en {path}")
                reason = f"HTTP {response.status_code}"
            if attempt < ATTEMPTS:
                log.warning("%s en %s, reintento %d", reason, path, attempt)
                time.sleep(self.wait * attempt)
        raise SyncError(f"El TPV no responde en {path} tras {ATTEMPTS} intentos ({reason})")

    def tab_ids(self, start: date, end: date) -> list[str]:
        """Ids de las comandas entre dos días, ambos incluidos."""
        ids = []
        while True:
            page = self.get(
                "/tabs",
                startDate=start.isoformat(),
                endDate=(end + timedelta(days=1)).isoformat(),
                limit=PAGE_SIZE,
                offset=len(ids),
            )
            ids += [tab["id"] for tab in page]
            if len(page) < PAGE_SIZE:
                return ids


def parse_bill(bill: dict) -> list[tuple]:
    """Convierte un ticket en filas de sales.

    La fuente de verdad es lo que se cobró (total menos impuestos). Los
    descuentos de la comanda entera no aparecen en las líneas, así que ese
    importe se reparte entre ellas en proporción a su precio.
    """
    if bill["deleted"]:
        return []

    prices = [max(p["price"] - p["discountAmount"], 0) for p in bill["products"]]
    charged = bill["total"] - bill["tax"]
    scale = charged / sum(prices) if sum(prices) else 0

    rows, accumulated, assigned = [], 0, 0
    for line, (product, price) in enumerate(zip(bill["products"], prices)):
        # Se redondea el acumulado, no cada línea: así la suma cuadra al céntimo.
        accumulated += price
        amount = round(accumulated * scale) - assigned
        assigned += amount
        rows.append((
            bill["id"], line, bill["finalizingTime"][:10],
            product["catalogProductId"], product["name"], product["quantity"], amount,
        ))
    return rows


def save_tabs(db: sqlite3.Connection, tabs: list[dict]) -> None:
    """Guarda todo o nada. Cada ticket sustituye a su versión anterior, así que
    repetir la carga no duplica ventas y un ticket anulado desaparece."""
    with db:
        for tab in tabs:
            for bill in tab["bills"]:
                db.execute("DELETE FROM sales WHERE bill_id = ?", (bill["id"],))
                db.executemany("INSERT INTO sales VALUES (?, ?, ?, ?, ?, ?, ?)", parse_bill(bill))


def first_pending_day(db: sqlite3.Connection, start: date) -> date:
    last = db.execute("SELECT MAX(sale_date) FROM sales").fetchone()[0]
    if last is None:
        return start
    return max(start, date.fromisoformat(last) - timedelta(days=REVIEW_DAYS))


def sync(db: sqlite3.Connection, client: PosClient, start: date, end: date) -> int:
    """Sincroniza por semanas hasta `end` incluido y devuelve cuántas comandas ha leído.

    Las semanas se guardan en orden. Si algo falla a mitad, la próxima vez
    sigue desde la última que se guardó.
    """
    day, count = first_pending_day(db, start), 0
    try:
        while day <= end:
            chunk_end = min(day + timedelta(days=CHUNK_DAYS - 1), end)
            tabs = [client.get(f"/tabs/{tab_id}") for tab_id in client.tab_ids(day, chunk_end)]
            save_tabs(db, tabs)
            count += len(tabs)
            day = chunk_end + timedelta(days=1)
    except SyncError as error:
        log_sync(db, "error", str(error))
        raise
    log_sync(db, "ok", f"{count} comandas leídas")
    return count


def log_sync(db: sqlite3.Connection, status: str, message: str) -> None:
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with db:
        db.execute("INSERT INTO sync_logs (status, message, synced_at) VALUES (?, ?, ?)", (status, message, now))
