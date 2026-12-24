"""Ejecuta todo el proceso con el TPV simulado:  python -m scripts.run_demo"""

import json
import logging
import sqlite3
import sys
import threading
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from datos_inventados.banco import movimientos
from datos_inventados.facturas import facturas
from scripts.bank import save_transactions
from scripts.catalog import load_catalog, load_fixed_costs
from scripts.export import build_dashboard
from scripts.purchases import save_invoices
from scripts.sync_sales import PosClient, SyncError, sync
from tpv_simulado.servidor import TOKEN, crear_servidor

ROOT = Path(__file__).parent.parent
MONTHS = 6


def open_db(path: str) -> sqlite3.Connection:
    db = sqlite3.connect(path)
    db.executescript((ROOT / "scripts" / "schema.sql").read_text(encoding="utf-8"))
    return db


def first_month(today: date) -> date:
    """El día 1 de hace seis meses: seis meses cerrados más el actual."""
    year, month = divmod(today.year * 12 + today.month - 1 - MONTHS, 12)
    return date(year, month + 1, 1)


def months_until(start: date, today: date) -> list[str]:
    first, last = (day.year * 12 + day.month - 1 for day in (start, today))
    return [f"{n // 12}-{n % 12 + 1:02d}" for n in range(first, last + 1)]


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    today = datetime.now(ZoneInfo("Europe/Madrid")).date()

    server = crear_servidor()
    threading.Thread(target=server.serve_forever, daemon=True).start()
    client = PosClient(f"http://127.0.0.1:{server.server_port}", TOKEN)

    start, yesterday = first_month(today), today - timedelta(days=1)
    db = open_db(str(ROOT / "demo.db"))
    load_catalog(db)
    load_fixed_costs(db, months_until(start, today))
    try:
        count = sync(db, client, start, yesterday)
    except SyncError as error:
        logging.error(error)
        return 1
    save_invoices(db, facturas(db, yesterday))
    save_transactions(db, movimientos(db, yesterday))

    target = ROOT / "frontend" / "public" / "datos.json"
    target.write_text(json.dumps(build_dashboard(db, today), ensure_ascii=False), encoding="utf-8")
    logging.info("%d comandas leídas. Datos del panel en %s", count, target.relative_to(ROOT))
    return 0


if __name__ == "__main__":
    sys.exit(main())
