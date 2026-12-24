"""Carta, recetas y precios inventados."""

# id: (nombre, categoría, precio con IVA en céntimos, peso en las ventas)
PRODUCTOS = {
    "margarita": ("Margarita", "pizza", 950, 18),
    "prosciutto": ("Prosciutto e funghi", "pizza", 1190, 14),
    "diavola": ("Diavola", "pizza", 1180, 13),
    "cuatro-quesos": ("Cuatro quesos", "pizza", 1250, 15),
    "burrata": ("Burrata y pesto", "pizza", 1390, 9),
    "vegetal": ("Vegetal", "pizza", 1120, 6),
    "tonno": ("Tonno e cipolla", "pizza", 1190, 5),
    "focaccia": ("Focaccia de romero", "entrante", 550, 8),
    "caprese": ("Ensalada caprese", "entrante", 980, 5),
    "tiramisu": ("Tiramisú", "postre", 520, 11),
    "agua": ("Agua 50 cl", "bebida", 180, 14),
    "refresco": ("Refresco", "bebida", 250, 20),
    "cerveza": ("Cerveza", "bebida", 280, 16),
}

# id: (nombre, unidad de compra, precio sin IVA en céntimos por esa unidad, proveedor)
INGREDIENTES = {
    "harina": ("Harina", "kg", 140, "Despensa Demo"),
    "levadura": ("Levadura", "kg", 900, "Despensa Demo"),
    "sal": ("Sal", "kg", 60, "Despensa Demo"),
    "aceite": ("Aceite de oliva", "l", 910, "Despensa Demo"),
    "tomate": ("Tomate", "kg", 210, "Despensa Demo"),
    "mozzarella": ("Mozzarella", "kg", 820, "Lácteos Demo"),
    "jamon": ("Jamón cocido", "kg", 880, "Frescos Demo"),
    "champinon": ("Champiñón", "kg", 420, "Frescos Demo"),
    "salami": ("Salami picante", "kg", 1150, "Frescos Demo"),
    "gorgonzola": ("Gorgonzola", "kg", 1180, "Lácteos Demo"),
    "parmesano": ("Parmesano", "kg", 1950, "Lácteos Demo"),
    "provolone": ("Provolone", "kg", 1090, "Lácteos Demo"),
    "burrata": ("Burrata", "ud", 215, "Lácteos Demo"),
    "pesto": ("Pesto", "kg", 1240, "Despensa Demo"),
    "verduras": ("Verduras", "kg", 310, "Frescos Demo"),
    "atun": ("Atún", "kg", 1080, "Despensa Demo"),
    "mascarpone": ("Mascarpone", "kg", 760, "Lácteos Demo"),
    "bizcocho": ("Bizcocho", "kg", 690, "Despensa Demo"),
    "caja": ("Caja", "ud", 24, "Envases Demo"),
    "agua": ("Agua 50 cl", "ud", 28, "Bebidas Demo"),
    "refresco": ("Refresco lata", "ud", 52, "Bebidas Demo"),
    "cerveza": ("Cerveza botella", "ud", 61, "Bebidas Demo"),
}

# Gramos de cada ingrediente para una bola de masa.
MASA = {"harina": 150, "levadura": 1, "sal": 4, "aceite": 3}

# "masa" es la receta de arriba. El resto va en g o ml, salvo lo que se compra por unidades.
RECETAS = {
    "margarita": {"masa": 1, "tomate": 90, "mozzarella": 120, "caja": 1},
    "prosciutto": {"masa": 1, "tomate": 90, "mozzarella": 110, "jamon": 70, "champinon": 60, "caja": 1},
    "diavola": {"masa": 1, "tomate": 90, "mozzarella": 110, "salami": 70, "caja": 1},
    "cuatro-quesos": {"masa": 1, "mozzarella": 130, "gorgonzola": 70, "parmesano": 50, "provolone": 70, "caja": 1},
    "burrata": {"masa": 1, "tomate": 60, "mozzarella": 60, "burrata": 1, "pesto": 40, "caja": 1},
    "vegetal": {"masa": 1, "tomate": 90, "mozzarella": 100, "verduras": 160, "caja": 1},
    "tonno": {"masa": 1, "tomate": 90, "mozzarella": 110, "atun": 80, "verduras": 40, "caja": 1},
    "focaccia": {"masa": 1, "aceite": 30},
    "caprese": {"tomate": 150, "mozzarella": 130, "pesto": 20},
    "tiramisu": {"mascarpone": 90, "bizcocho": 50},
    "agua": {"agua": 1},
    "refresco": {"refresco": 1},
    "cerveza": {"cerveza": 1},
}

# Concepto, categoría, céntimos al mes sin IVA, % de IVA y día en que se paga (31: el último del mes).
GASTOS_FIJOS = [
    ("Nóminas", "personal", 480000, 0, 31),
    ("Seguridad Social", "personal", 160000, 0, 31),
    ("Alquiler del local", "alquiler", 160000, 21, 1),
    ("Luz y gas", "suministros", 71000, 21, 8),
    ("Agua", "suministros", 17000, 10, 12),
    ("Gestoría", "otros", 22000, 21, 5),
    ("Seguro del local", "otros", 23000, 0, 5),
]
