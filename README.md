# Squisita Analytics (demo)

Panel de costes y márgenes para una pizzería. Lee las ventas del TPV, calcula lo que cuesta hacer cada producto y enseña cuánto deja. También reúne las compras, los gastos fijos y los movimientos del banco.

El proyecto original lo uso en mi negocio, [Squisita Pizzería](https://squisitapizzeria.es), y es privado porque trabaja con datos reales. Esta es una versión reducida para poder enseñarlo. **Todas las ventas, recetas, precios y gastos de este repositorio son inventados.**

![Panel con ingresos, coste y margen por mes](docs/panel.png)

## El problema

El TPV me decía cuánto vendía, pero no cuánto ganaba con cada producto. Para saberlo hay que juntar las ventas con la receta de cada plato y el precio de sus ingredientes.

En los datos de la demo se ve bien por qué importa: la cuatro quesos está entre lo que más factura y, a la vez, es lo que menos margen deja.

![Margen de cada producto, de menor a mayor](docs/productos.png)

## Los paneles

| Panel | Para qué sirve |
|---|---|
| Dashboard | Ingresos, coste, margen y resultado de cada mes |
| Ventas | Evolución, ranking y Pareto de productos, categorías, calendario de actividad, tendencias y productos que se piden juntos |
| Productos | Margen de cada producto de la carta |
| Compras | Líneas de las facturas de proveedor y asignación de las que no se reconocen |
| Ingredientes | Precios de compra y escandallo de cada producto |
| Gastos fijos | Gastos de cada mes, con y sin IVA |
| Banco | Entradas, salidas, saldo y gasto por categoría |
| Configuración | Receta de la masa, que comparten todas las pizzas |

![Calendario de ventas con el detalle de un día](docs/ventas-calendario.png)

![Productos fabricados con el coste de cada ingrediente](docs/ingredientes.png)

![Entradas, salidas y saldo del banco](docs/banco.png)

En `docs/` están las capturas de los demás.

## Cómo funciona

```mermaid
flowchart LR
  A[API del TPV] -->|sync_sales.py| B[(Base de datos)]
  C[Facturas de proveedor] -->|purchases.py| B
  F[Movimientos del banco] -->|bank.py| B
  G[Recetas y gastos fijos] -->|catalog.py| B
  B -->|vistas SQL| D[datos.json]
  D --> E[Panel en React]
```

GitHub Actions repite el proceso cada mañana: pasa los tests, sincroniza las ventas y publica el panel.

| Carpeta | Qué hay |
|---|---|
| `tpv_simulado/` | Una API REST de mentira que imita la del TPV, con sus páginas, descuentos y tickets anulados |
| `datos_inventados/` | La carta, las recetas, las facturas y los movimientos inventados |
| `scripts/sync_sales.py` | Lee la API y guarda las ventas |
| `scripts/purchases.py` | Guarda las facturas, reconoce los ingredientes y actualiza sus precios |
| `scripts/bank.py` | Clasifica los movimientos del banco por su concepto |
| `scripts/schema.sql` | Tablas y vistas que calculan costes y márgenes |
| `frontend/` | El panel |
| `tests/` y `frontend/tests/` | Tests de la sincronización, los cálculos y los análisis |

## Decisiones

- **Se guarda lo que se cobró, no el precio de carta.** Un descuento sobre toda la comanda no aparece en las líneas del ticket, así que se reparte entre ellas en proporción a su precio. La suma cuadra al céntimo.
- **Repetir la sincronización no duplica ventas.** Cada ticket sustituye a su versión anterior y siempre se repasan los últimos tres días, por si se anuló alguno.
- **Si la API falla, se nota.** Los fallos pasajeros se reintentan. Si no se arregla, el proceso se para, lo deja registrado y la próxima vez sigue por donde iba. Saltarse un día en silencio es peor que un error.
- **El coste no se guarda, se calcula.** Está en vistas SQL, así que al cambiar el precio de un ingrediente se actualiza todo.
- **Un coste desconocido no es un coste cero.** Si a un producto le falta la receta o algún precio, sale "Sin datos" y el panel avisa.
- **Se compara lo comparable.** Un sábado se mide con otros sábados, y los meses o semanas a medias no cuentan como una caída.

## Probarlo

Hace falta Python 3.11 o posterior y Node 22. No necesita cuentas ni claves.

```bash
pip install -r requirements-dev.txt
pytest
python -m scripts.run_demo

cd frontend
npm install
npm run dev
```

## Diferencias con el original

- La base de datos original es PostgreSQL, en Supabase. Aquí es SQLite para que funcione sin crear ninguna cuenta.
- El original tiene inicio de sesión y guarda lo que se edita. Aquí los cambios se pierden al recargar.
- El original importa las facturas y los extractos del banco. Aquí se generan solos a partir de las ventas.
- Los márgenes de meses pasados se calculan con el precio actual de los ingredientes. No hay histórico de precios, tampoco en el original.
