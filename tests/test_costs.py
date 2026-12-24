from datetime import date

import pytest

from scripts.catalog import load_catalog
from scripts.export import build_dashboard
from scripts.run_demo import first_month, months_until, open_db
from scripts.sync_sales import log_sync


@pytest.fixture
def db():
    connection = open_db(":memory:")
    yield connection
    connection.close()


@pytest.fixture
def pizza(db):
    """Masa: 0,2 kg de harina a 1 €. Pizza: esa masa, 100 g de queso a 10 €/kg y una caja de 0,25 €."""
    db.executemany(
        "INSERT INTO ingredients (id, name, unit, current_price) VALUES (?, ?, ?, ?)",
        [("harina", "Harina", "kg", 100), ("queso", "Queso", "kg", 1000), ("caja", "Caja", "ud", 25)],
    )
    db.execute("INSERT INTO products VALUES ('pizza', 'Pizza', 'pizza', 1100)")
    db.execute("INSERT INTO recipe_base VALUES ('harina', 200)")
    db.executemany(
        "INSERT INTO recipes VALUES ('pizza', ?, ?, ?, ?)",
        [(None, 1, "ud", 1), ("queso", 100, "g", 0), ("caja", 1, "ud", 0)],
    )
    return db


def cost(db):
    return db.execute("SELECT unit_cost FROM v_product_cost WHERE product_id = 'pizza'").fetchone()[0]


def sell(db, product, day, quantity=1, total=1000):
    line = db.execute("SELECT COUNT(*) FROM sales").fetchone()[0]
    db.execute("INSERT INTO sales VALUES ('t', ?, ?, ?, ?, ?, ?)", (line, day, product, product, quantity, total))


def test_suma_masa_gramos_y_unidades(pizza):
    assert cost(pizza) == pytest.approx(20 + 100 + 25)


@pytest.mark.parametrize("ingredient", ["harina", "queso"])
def test_si_falta_un_precio_el_coste_es_desconocido(pizza, ingredient):
    pizza.execute("UPDATE ingredients SET current_price = NULL WHERE id = ?", (ingredient,))
    assert cost(pizza) is None


def test_las_ventas_sin_coste_se_cuentan_aparte(pizza):
    sell(pizza, "pizza", "2026-11-10", quantity=2, total=2000)
    sell(pizza, "nuevo", "2026-11-11", total=500)
    row = pizza.execute("SELECT revenue, cogs, uncosted_revenue FROM v_pl_monthly").fetchone()
    assert row == (2500, pytest.approx(290), 500)


def test_solo_salen_semanas_completas_y_en_orden(pizza):
    for day in ("2027-01-04", "2027-01-03", "2026-12-28", "2026-12-27"):
        sell(pizza, "pizza", day)
    log_sync(pizza, "ok", "")
    weekly = build_dashboard(pizza, date(2027, 1, 5))["weekly"]
    assert [(w["monday"], w["revenue"]) for w in weekly] == [
        ("2026-12-21", 1000), ("2026-12-28", 2000),
    ]


def test_toda_la_carta_tiene_coste(db):
    load_catalog(db)
    log_sync(db, "ok", "")
    assert all(p["cost"] for p in build_dashboard(db, date(2026, 12, 1))["products"])


def test_seis_meses_atras_cruzando_el_ano():
    assert first_month(date(2026, 12, 24)) == date(2026, 6, 1)
    assert first_month(date(2027, 3, 31)) == date(2026, 9, 1)


def test_meses_cruzando_el_ano():
    assert months_until(date(2026, 11, 1), date(2027, 1, 5)) == ["2026-11", "2026-12", "2027-01"]
