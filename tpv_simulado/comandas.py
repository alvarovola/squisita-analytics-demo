"""Genera comandas inventadas. El mismo día devuelve siempre las mismas."""

import random
from datetime import date

from datos_inventados.catalogo import PRODUCTOS

# Comandas medias de lunes a domingo. El lunes está cerrado.
COMANDAS_POR_DIA = [0, 22, 25, 30, 48, 56, 42]


def comandas_del_dia(dia: date) -> list[dict]:
    azar = random.Random(f"tpv-{dia.isoformat()}")
    media = COMANDAS_POR_DIA[dia.weekday()]
    cuantas = round(media * azar.uniform(0.8, 1.2))
    return [_comanda(azar, dia, numero) for numero in range(1, cuantas + 1)]


def _comanda(azar: random.Random, dia: date, numero: int) -> dict:
    codigos = list(PRODUCTOS)
    elegidos = azar.choices(codigos, [PRODUCTOS[c][3] for c in codigos], k=azar.randint(1, 5))
    lineas = []
    for codigo in sorted(set(elegidos)):
        nombre, _, precio, _ = PRODUCTOS[codigo]
        cantidad = elegidos.count(codigo)
        lineas.append({
            "catalogProductId": codigo,
            "name": nombre,
            "quantity": cantidad,
            "price": precio * cantidad,
            # De vez en cuando se invita a un producto o se rebaja a la mitad.
            "discountAmount": round(precio * cantidad * azar.choice([0.5, 1])) if azar.random() < 0.02 else 0,
        })

    total = sum(linea["price"] - linea["discountAmount"] for linea in lineas)
    # Las promociones de la comanda entera solo se ven en el total, no en las líneas.
    if azar.random() < 0.08:
        total = round(total * 0.9)

    identificador = f"{dia:%Y%m%d}-{numero:03d}"
    hora = f"{dia.isoformat()}T{azar.choice([13, 14, 15, 20, 21, 22])}:{azar.randint(0, 59):02d}:00"
    return {
        "id": identificador,
        "closeTime": hora,
        "bills": [{
            "id": f"ticket-{identificador}",
            "finalizingTime": hora,
            "total": total,
            "tax": total - round(total / 1.10),
            "deleted": azar.random() < 0.03,
            "products": lineas,
        }],
    }
