"""Movimientos bancarios inventados, a juego con las ventas, las facturas y los gastos fijos."""

import calendar
import random
import sqlite3
from datetime import date, timedelta

from datos_inventados.catalogo import GASTOS_FIJOS

IVA = 0.10
CON_TARJETA = 0.72
DIA_DE_PAGO = {concepto: dia for concepto, _, _, _, dia in GASTOS_FIJOS}


def movimientos(db: sqlite3.Connection, hasta: date) -> list[tuple[str, str, str, int]]:
    """Devuelve (fecha, banco, concepto, céntimos) hasta el día indicado, en orden."""
    filas = []

    def apuntar(dia: date, banco: str, concepto: str, importe: float) -> None:
        if dia <= hasta:
            filas.append((dia.isoformat(), banco, concepto, round(importe)))

    for dia, ventas in db.execute("SELECT sale_date, SUM(total_price) FROM sales GROUP BY sale_date"):
        apuntar(date.fromisoformat(dia) + timedelta(days=1), "Banco A", "Liquidación datáfono", ventas * (1 + IVA) * CON_TARJETA)
    for lunes, ventas in db.execute(
        "SELECT date(sale_date, '-6 days', 'weekday 1') AS monday, SUM(total_price) FROM sales GROUP BY monday"
    ):
        apuntar(date.fromisoformat(lunes) + timedelta(days=7), "Banco A", "Ingreso de efectivo", ventas * (1 + IVA) * (1 - CON_TARJETA))

    for proveedor, factura, fecha, total in db.execute(
        "SELECT supplier, invoice_number, invoice_date, SUM(total_price) FROM purchases GROUP BY supplier, invoice_number"
    ):
        apuntar(date.fromisoformat(fecha) + timedelta(days=7), "Banco A", f"Recibo {proveedor} {factura}", -total * (1 + IVA))

    for periodo, concepto, importe in db.execute("SELECT period, concept, amount_with_vat FROM fixed_costs"):
        apuntar(_dia(periodo, DIA_DE_PAGO[concepto]), "Banco B", concepto, -importe)

    for (periodo,) in db.execute("SELECT DISTINCT period FROM fixed_costs"):
        apuntar(_dia(periodo, 10), "Banco B", "Cuota préstamo horno", -31000)
        apuntar(_dia(periodo, 31), "Banco A", "Comisión de mantenimiento", -1500)
        azar = random.Random(f"tarjeta-{periodo}")
        for _ in range(3):
            apuntar(_dia(periodo, azar.randint(2, 27)), "Banco A", "Compra con tarjeta", -azar.randint(1500, 9000))
        if periodo[5:] in ("01", "04", "07", "10"):
            apuntar(_dia(periodo, 20), "Banco B", "Impuestos del trimestre", -_iva_del_trimestre(db, periodo))

    return sorted(filas)


def _dia(periodo: str, dia: int) -> date:
    ano, mes = map(int, periodo.split("-"))
    return date(ano, mes, min(dia, calendar.monthrange(ano, mes)[1]))


def _iva_del_trimestre(db: sqlite3.Connection, periodo: str) -> float:
    """El IVA cobrado menos el pagado en los tres meses anteriores."""
    rango = {"fin": f"{periodo}-01"}
    ventas, compras, gastos = (
        db.execute(sql, rango).fetchone()[0] or 0
        for sql in (
            "SELECT SUM(total_price) FROM sales WHERE sale_date >= date(:fin, '-3 months') AND sale_date < :fin",
            "SELECT SUM(total_price) FROM purchases WHERE invoice_date >= date(:fin, '-3 months') AND invoice_date < :fin",
            """SELECT SUM(amount_with_vat - amount) FROM fixed_costs
               WHERE period >= substr(date(:fin, '-3 months'), 1, 7) AND period < substr(:fin, 1, 7)""",
        )
    )
    return (ventas - compras) * IVA - gastos
