import threading
from datetime import date, timedelta
from http.server import BaseHTTPRequestHandler, HTTPServer

import pytest

from scripts.run_demo import open_db
from scripts.sync_sales import ATTEMPTS, PosClient, SyncError, first_pending_day, parse_bill, save_tabs, sync
from tpv_simulado.comandas import comandas_del_dia
from tpv_simulado.servidor import TOKEN, crear_servidor

MARTES, DOMINGO = date(2026, 11, 10), date(2026, 11, 15)


def start(server):
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{server.server_port}"


@pytest.fixture
def db():
    connection = open_db(":memory:")
    yield connection
    connection.close()


@pytest.fixture
def client():
    server = crear_servidor()
    yield PosClient(start(server), TOKEN, wait=0)
    server.shutdown()
    server.server_close()


def product(id="pizza", price=1100, quantity=1, discount=0):
    return {"catalogProductId": id, "name": id, "quantity": quantity, "price": price, "discountAmount": discount}


def bill(*products, total, tax=0, deleted=False):
    return {
        "id": "t1", "finalizingTime": "2026-11-10T21:00:00", "total": total, "tax": tax,
        "deleted": deleted, "products": list(products),
    }


def amounts(rows):
    return [row[-1] for row in rows]


def test_quita_el_iva():
    assert amounts(parse_bill(bill(product(price=1100), total=1100, tax=100))) == [1000]


def test_reparte_el_descuento_de_la_comanda_entre_las_lineas():
    rows = parse_bill(bill(product("a", 1000), product("b", 3000), total=2000))
    assert amounts(rows) == [500, 1500]


def test_el_descuento_de_una_linea_solo_afecta_a_esa_linea():
    rows = parse_bill(bill(product("a", 1000, discount=1000), product("b", 500), total=500))
    assert amounts(rows) == [0, 500]


def test_las_lineas_suman_exactamente_lo_cobrado():
    rows = parse_bill(bill(product("a", 333), product("b", 333), product("c", 333), total=1000))
    assert sum(amounts(rows)) == 1000


def test_lee_todas_las_paginas(client):
    expected = [tab["id"] for n in range(6) for tab in comandas_del_dia(MARTES + timedelta(days=n))]
    assert len(expected) > 200  # al menos tres páginas
    assert client.tab_ids(MARTES, DOMINGO) == expected


def test_repetir_la_sincronizacion_no_duplica(db, client):
    def totals():
        return db.execute("SELECT COUNT(*), SUM(total_price) FROM sales").fetchone()

    sync(db, client, MARTES, DOMINGO)
    first = totals()
    charged = sum(
        b["total"] - b["tax"]
        for n in range(6) for tab in comandas_del_dia(MARTES + timedelta(days=n))
        for b in tab["bills"] if not b["deleted"]
    )
    assert first[1] == charged
    sync(db, client, MARTES, DOMINGO)
    assert totals() == first


def test_un_ticket_anulado_despues_deja_de_contar(db):
    save_tabs(db, [{"bills": [bill(product(), total=1100)]}])
    assert db.execute("SELECT COUNT(*) FROM sales").fetchone()[0] == 1
    save_tabs(db, [{"bills": [bill(product(), total=1100, deleted=True)]}])
    assert db.execute("SELECT COUNT(*) FROM sales").fetchone()[0] == 0


def test_repasa_los_ultimos_dias(db):
    assert first_pending_day(db, date(2026, 6, 1)) == date(2026, 6, 1)
    save_tabs(db, [{"bills": [bill(product(), total=1100)]}])
    assert first_pending_day(db, date(2026, 6, 1)) == date(2026, 11, 7)


def test_un_token_rechazado_queda_registrado(db, client):
    client.session.headers["Authorization"] = "Bearer caducado"
    with pytest.raises(SyncError, match="token"):
        sync(db, client, MARTES, DOMINGO)
    status, message = db.execute("SELECT status, message FROM sync_logs").fetchone()
    assert status == "error" and "token" in message


@pytest.mark.parametrize("failures, recovers", [(ATTEMPTS - 1, True), (ATTEMPTS, False)])
def test_reintenta_los_fallos_pasajeros(failures, recovers):
    calls = []

    class Unstable(BaseHTTPRequestHandler):
        def do_GET(self):
            calls.append(self.path)
            self.send_response(503 if len(calls) <= failures else 200)
            self.send_header("Content-Length", "2")
            self.end_headers()
            self.wfile.write(b"[]")

        def log_message(self, *args):
            pass

    server = HTTPServer(("127.0.0.1", 0), Unstable)
    client = PosClient(start(server), "x", wait=0)
    if recovers:
        assert client.tab_ids(MARTES, DOMINGO) == []
    else:
        with pytest.raises(SyncError, match="no responde"):
            client.tab_ids(MARTES, DOMINGO)
    assert len(calls) == ATTEMPTS
    server.shutdown()
    server.server_close()
