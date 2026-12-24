"""Facturas de proveedor inventadas: cada semana se compra lo que se ha gastado."""

import math
import random
import sqlite3
from collections import defaultdict
from datetime import date, timedelta

from datos_inventados.catalogo import INGREDIENTES, MASA, RECETAS

MERMA = 1.04


def facturas(db: sqlite3.Connection, hoy: date) -> list[dict]:
    gastado = defaultdict(lambda: defaultdict(float))
    for lunes, producto, unidades in db.execute(
        """SELECT date(sale_date, '-6 days', 'weekday 1') AS monday, product_id, SUM(quantity)
           FROM sales GROUP BY monday, product_id ORDER BY monday"""
    ):
        for ingrediente, cantidad in _ingredientes(producto).items():
            gastado[lunes][ingrediente] += cantidad * unidades

    resultado = []
    for lunes, ingredientes in gastado.items():
        fecha = date.fromisoformat(lunes) + timedelta(days=7)
        if fecha > hoy:
            continue
        por_proveedor = defaultdict(list)
        for ingrediente in INGREDIENTES:
            if ingrediente in ingredientes:
                proveedor = INGREDIENTES[ingrediente][3]
                por_proveedor[proveedor].append(_linea(ingrediente, ingredientes[ingrediente], fecha))
        for proveedor, lineas in por_proveedor.items():
            resultado.append({
                "supplier": proveedor,
                "invoice_number": f"{proveedor[0]}-{fecha:%y%m%d}",
                "invoice_date": fecha.isoformat(),
                "lines": lineas,
            })
    return resultado


def _ingredientes(producto: str) -> dict[str, float]:
    """Lo que gasta una unidad del producto, con la masa ya desglosada."""
    receta = dict(RECETAS[producto])
    for _ in range(receta.pop("masa", 0)):
        for ingrediente, gramos in MASA.items():
            receta[ingrediente] = receta.get(ingrediente, 0) + gramos
    return receta


def _linea(ingrediente: str, cantidad: float, fecha: date) -> dict:
    nombre, unidad, precio, _ = INGREDIENTES[ingrediente]
    azar = random.Random(f"factura-{ingrediente}-{fecha}")
    if unidad == "ud":
        cantidad = math.ceil(cantidad * MERMA)
    else:
        cantidad = math.ceil(cantidad / 1000 * MERMA * 10) / 10
    # A veces el proveedor cambia el nombre y la línea se queda sin reconocer.
    if azar.random() < 0.03:
        nombre = f"{nombre} (formato nuevo)"
    # El precio se mueve un poco de un mes a otro.
    variacion = random.Random(f"precio-{ingrediente}-{fecha:%Y%m}").uniform(-0.03, 0.03)
    return {"description": nombre, "quantity": cantidad, "unit": unidad, "unit_price": round(precio * (1 + variacion))}
