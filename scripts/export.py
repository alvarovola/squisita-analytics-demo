"""Prepara el JSON que lee el panel."""

import sqlite3
from datetime import date

VAT = 1.10


def build_dashboard(db: sqlite3.Connection, today: date) -> dict:
    db.row_factory = sqlite3.Row

    def rows(sql: str, *params) -> list[dict]:
        return [dict(row) for row in db.execute(sql, params)]

    products = rows(
        """SELECT p.id, p.name, p.category, p.price, vc.unit_cost AS cost
           FROM products p LEFT JOIN v_product_cost vc ON vc.product_id = p.id"""
    )
    for product in products:
        # Los ingredientes se apuntan sin IVA: el precio de venta, también.
        product["price"] /= VAT

    return {
        "currentMonth": today.isoformat()[:7],
        "monthly": rows("SELECT * FROM v_pl_monthly ORDER BY month"),
        # Solo semanas completas, identificadas por su lunes.
        "weekly": rows(
            """SELECT date(sale_date, '-6 days', 'weekday 1') AS monday, SUM(total_price) AS revenue
               FROM sales GROUP BY monday HAVING date(monday, '+7 days') <= ? ORDER BY monday""",
            today.isoformat(),
        ),
        "productSales": rows(
            """SELECT substr(sale_date, 1, 7) AS month, product_id AS id, product_name AS name,
                      SUM(quantity) AS units, SUM(total_price) AS revenue
               FROM sales GROUP BY month, name ORDER BY month, revenue DESC"""
        ),
        "products": products,
        "tickets": _tickets(db),
        "ingredients": rows("SELECT id, name, unit, supplier, current_price AS price, price_date AS date FROM ingredients ORDER BY name"),
        "dough": rows("SELECT ingredient_id AS id, quantity_grams AS quantity FROM recipe_base ORDER BY quantity DESC"),
        "recipes": rows("SELECT product_id AS product, ingredient_id AS ingredient, quantity, unit FROM recipes"),
        "purchases": rows(
            """SELECT supplier, invoice_number AS invoice, line, invoice_date AS date, description,
                      ingredient_id AS ingredient, quantity, unit, unit_price AS price, total_price AS total
               FROM purchases ORDER BY date DESC, supplier, line"""
        ),
        "fixedCosts": rows("SELECT id, period, concept, category, amount, amount_with_vat AS withVat FROM fixed_costs ORDER BY id"),
        "bank": rows("SELECT id, booking_date AS date, bank, description, category, amount FROM bank_transactions ORDER BY date, id"),
        "sync": rows("SELECT status, message, synced_at FROM sync_logs ORDER BY id DESC LIMIT 1")[0],
    }


def _tickets(db: sqlite3.Connection) -> list[list]:
    """Todas las ventas como [fecha, [[producto, unidades, importe], ...]], para que el JSON pese poco."""
    tickets = {}
    for bill, day, product, quantity, total in db.execute(
        "SELECT bill_id, sale_date, product_name, quantity, total_price FROM sales ORDER BY sale_date, bill_id, line"
    ):
        tickets.setdefault(bill, [day, []])[1].append([product, quantity, total])
    return list(tickets.values())
