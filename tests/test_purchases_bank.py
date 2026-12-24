import pytest

from scripts.bank import categorize, save_transactions
from scripts.purchases import save_invoices
from scripts.run_demo import open_db


@pytest.fixture
def db():
    connection = open_db(":memory:")
    connection.execute("INSERT INTO ingredients (id, name, unit, current_price) VALUES ('queso', 'Queso', 'kg', 1000)")
    connection.execute("INSERT INTO ingredient_aliases VALUES ('Lácteos', 'QUESO 1KG', 'queso')")
    yield connection
    connection.close()


def invoice(date="2026-11-02", number="1", description="QUESO 1KG", price=1100):
    line = {"description": description, "quantity": 2.5, "unit": "kg", "unit_price": price}
    return {"supplier": "Lácteos", "invoice_number": number, "invoice_date": date, "lines": [line]}


def price(db):
    return db.execute("SELECT current_price FROM ingredients").fetchone()[0]


def test_una_factura_actualiza_el_precio(db):
    save_invoices(db, [invoice()])
    assert price(db) == 1100
    assert db.execute("SELECT ingredient_id, total_price FROM purchases").fetchone() == ("queso", 2750)


def test_una_factura_atrasada_no_pisa_el_precio(db):
    save_invoices(db, [invoice(), invoice(date="2026-10-01", number="0", price=900)])
    assert price(db) == 1100


def test_repetir_una_factura_no_la_duplica(db):
    save_invoices(db, [invoice(), invoice()])
    assert db.execute("SELECT COUNT(*) FROM purchases").fetchone()[0] == 1


def test_una_linea_desconocida_se_guarda_sin_ingrediente(db):
    save_invoices(db, [invoice(description="QUESO NUEVO")])
    assert db.execute("SELECT ingredient_id FROM purchases").fetchone()[0] is None
    assert price(db) == 1000


@pytest.mark.parametrize("description, category", [
    ("Liquidación datáfono", "ventas"),
    ("Recibo Lácteos 123", "proveedores"),
    ("Recibo Aguas y Refrescos 7", "proveedores"),  # antes que "agua"
    ("Agua", "suministros"),
    ("Seguridad Social", "personal"),
    ("Seguro del local", "servicios"),
    ("Compra con tarjeta", "otros"),
])
def test_categorias_del_banco(description, category):
    assert categorize(description, ["Lácteos", "Aguas y Refrescos"]) == category


def test_volver_a_cargar_el_banco_no_duplica(db):
    rows = [("2026-11-02", "Banco A", "Alquiler del local", -1000)]
    save_transactions(db, rows)
    save_transactions(db, rows)
    assert db.execute("SELECT category, amount FROM bank_transactions").fetchall() == [("alquiler", -1000)]
