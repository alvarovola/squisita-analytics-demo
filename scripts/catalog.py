"""Carga en la base de datos la carta, las recetas y los gastos fijos inventados."""

import random
import sqlite3

from datos_inventados.catalogo import GASTOS_FIJOS, INGREDIENTES, MASA, PRODUCTOS, RECETAS

RECIPE_UNITS = {"kg": "g", "l": "ml", "ud": "ud"}


def load_catalog(db: sqlite3.Connection) -> None:
    recipes = []
    for product, lines in RECETAS.items():
        for ingredient, quantity in lines.items():
            if ingredient == "masa":
                recipes.append((product, None, quantity, "ud", 1))
            else:
                unit = RECIPE_UNITS[INGREDIENTES[ingredient][1]]
                recipes.append((product, ingredient, quantity, unit, 0))

    with db:
        for table in ("recipes", "recipe_base", "ingredient_aliases", "products", "ingredients"):
            db.execute(f"DELETE FROM {table}")
        db.executemany(
            "INSERT INTO ingredients (id, name, unit, current_price, supplier) VALUES (?, ?, ?, ?, ?)",
            [(id, *values) for id, values in INGREDIENTES.items()],
        )
        db.executemany(
            "INSERT INTO products VALUES (?, ?, ?, ?)",
            [(id, name, category, price) for id, (name, category, price, _) in PRODUCTOS.items()],
        )
        db.executemany("INSERT INTO recipe_base VALUES (?, ?)", MASA.items())
        db.executemany("INSERT INTO recipes VALUES (?, ?, ?, ?, ?)", recipes)
        db.executemany(
            "INSERT INTO ingredient_aliases VALUES (?, ?, ?)",
            [(supplier, name, id) for id, (name, _, _, supplier) in INGREDIENTES.items()],
        )


def load_fixed_costs(db: sqlite3.Connection, months: list[str]) -> None:
    rows = []
    for month in months:
        for concept, category, amount, vat, _ in GASTOS_FIJOS:
            if category == "suministros":  # lo único que cambia de un mes a otro
                amount = round(amount * random.Random(f"{month}-{concept}").uniform(0.85, 1.15))
            rows.append((month, concept, category, amount, round(amount * (1 + vat / 100))))
    with db:
        db.execute("DELETE FROM fixed_costs")
        db.executemany(
            "INSERT INTO fixed_costs (period, concept, category, amount, amount_with_vat) VALUES (?, ?, ?, ?, ?)", rows
        )
