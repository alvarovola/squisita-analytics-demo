"""Guarda las facturas de proveedor y actualiza el precio de los ingredientes."""

import sqlite3


def save_invoices(db: sqlite3.Connection, invoices: list[dict]) -> None:
    """Repetir una factura no la duplica: sustituye a la anterior."""
    with db:
        for invoice in invoices:
            key = (invoice["supplier"], invoice["invoice_number"])
            db.execute("DELETE FROM purchases WHERE supplier = ? AND invoice_number = ?", key)
            for number, line in enumerate(invoice["lines"]):
                ingredient = _find_ingredient(db, invoice["supplier"], line["description"])
                db.execute(
                    "INSERT INTO purchases VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (*key, number, invoice["invoice_date"], line["description"], ingredient,
                     line["quantity"], line["unit"], line["unit_price"], round(line["quantity"] * line["unit_price"])),
                )
                # Una factura atrasada no pisa un precio más reciente.
                db.execute(
                    """UPDATE ingredients SET current_price = ?, price_date = ?
                       WHERE id = ? AND COALESCE(price_date, '') <= ?""",
                    (line["unit_price"], invoice["invoice_date"], ingredient, invoice["invoice_date"]),
                )


def _find_ingredient(db: sqlite3.Connection, supplier: str, description: str) -> str | None:
    row = db.execute(
        "SELECT ingredient_id FROM ingredient_aliases WHERE supplier = ? AND description = ?", (supplier, description)
    ).fetchone()
    return row[0] if row else None
