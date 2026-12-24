"""Clasifica los movimientos del banco por su concepto y los guarda."""

import sqlite3

# Gana la primera regla que encaja.
RULES = [
    ("ventas", ("datáfono", "ingreso de efectivo")),
    ("personal", ("nómina", "seguridad social")),
    ("impuestos", ("impuesto",)),
    ("alquiler", ("alquiler",)),
    ("suministros", ("luz", "gas", "agua")),
    ("financiacion", ("préstamo",)),
    ("bancario", ("comisión",)),
    ("servicios", ("gestoría", "seguro")),
]


def categorize(description: str, suppliers: list[str]) -> str:
    text = description.lower()
    if any(supplier.lower() in text for supplier in suppliers):
        return "proveedores"
    for category, words in RULES:
        if any(word in text for word in words):
            return category
    return "otros"


def save_transactions(db: sqlite3.Connection, rows: list[tuple[str, str, str, int]]) -> None:
    suppliers = [name for (name,) in db.execute("SELECT DISTINCT supplier FROM purchases")]
    with db:
        db.execute("DELETE FROM bank_transactions")
        db.executemany(
            """INSERT INTO bank_transactions (booking_date, bank, description, category, amount)
               VALUES (?, ?, ?, ?, ?)""",
            [(day, bank, description, categorize(description, suppliers), amount) for day, bank, description, amount in rows],
        )
