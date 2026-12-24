-- Tablas y vistas de la demo. Todos los importes son céntimos enteros.

CREATE TABLE IF NOT EXISTS ingredients (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  unit          TEXT NOT NULL,     -- kg, l, ud
  current_price INTEGER,           -- por unidad, sin IVA
  supplier      TEXT,
  price_date    TEXT               -- fecha de la factura de la que sale el precio
);

CREATE TABLE IF NOT EXISTS products (
  id       TEXT PRIMARY KEY,       -- el id que usa el TPV
  name     TEXT NOT NULL,
  category TEXT NOT NULL,          -- pizza, bebida, postre, entrante
  price    INTEGER NOT NULL        -- con IVA
);

-- La masa es una receta aparte porque la comparten todas las pizzas
CREATE TABLE IF NOT EXISTS recipe_base (
  ingredient_id  TEXT PRIMARY KEY REFERENCES ingredients(id),
  quantity_grams REAL NOT NULL
);

-- Escandallo: lo que lleva cada producto
CREATE TABLE IF NOT EXISTS recipes (
  product_id       TEXT NOT NULL REFERENCES products(id),
  ingredient_id    TEXT REFERENCES ingredients(id),  -- NULL en la línea de la masa
  quantity         REAL NOT NULL,
  unit             TEXT NOT NULL,                    -- g, ml, ud
  uses_base_recipe INTEGER NOT NULL DEFAULT 0,
  UNIQUE (product_id, ingredient_id)
);

-- Una fila por línea de ticket. No hay clave externa a products a propósito:
-- una venta nunca se pierde porque falte dar de alta el producto.
CREATE TABLE IF NOT EXISTS sales (
  bill_id      TEXT NOT NULL,
  line         INTEGER NOT NULL,
  sale_date    TEXT NOT NULL,
  product_id   TEXT,
  product_name TEXT NOT NULL,
  quantity     INTEGER NOT NULL,
  total_price  INTEGER NOT NULL,   -- cobrado de verdad, sin IVA
  PRIMARY KEY (bill_id, line)
);
CREATE INDEX IF NOT EXISTS sales_date ON sales (sale_date);

-- Cómo llama cada proveedor a cada ingrediente en sus facturas
CREATE TABLE IF NOT EXISTS ingredient_aliases (
  supplier      TEXT NOT NULL,
  description   TEXT NOT NULL,
  ingredient_id TEXT NOT NULL REFERENCES ingredients(id),
  PRIMARY KEY (supplier, description)
);

-- Una fila por línea de factura
CREATE TABLE IF NOT EXISTS purchases (
  supplier       TEXT NOT NULL,
  invoice_number TEXT NOT NULL,
  line           INTEGER NOT NULL,
  invoice_date   TEXT NOT NULL,
  description    TEXT NOT NULL,                    -- tal como viene en la factura
  ingredient_id  TEXT REFERENCES ingredients(id),  -- NULL si no se reconoce
  quantity       REAL NOT NULL,
  unit           TEXT NOT NULL,
  unit_price     INTEGER NOT NULL,                 -- sin IVA
  total_price    INTEGER NOT NULL,
  PRIMARY KEY (supplier, invoice_number, line)
);

CREATE TABLE IF NOT EXISTS fixed_costs (
  id              INTEGER PRIMARY KEY,
  period          TEXT NOT NULL,     -- 2026-12
  concept         TEXT NOT NULL,
  category        TEXT NOT NULL,     -- alquiler, personal, suministros, otros
  amount          INTEGER NOT NULL,  -- sin IVA
  amount_with_vat INTEGER NOT NULL,
  UNIQUE (period, concept)
);

CREATE TABLE IF NOT EXISTS bank_transactions (
  id           INTEGER PRIMARY KEY,
  booking_date TEXT NOT NULL,
  bank         TEXT NOT NULL,
  description  TEXT NOT NULL,
  category     TEXT NOT NULL,
  amount       INTEGER NOT NULL      -- negativo si es un gasto
);

CREATE TABLE IF NOT EXISTS sync_logs (
  id        INTEGER PRIMARY KEY,
  status    TEXT NOT NULL,         -- ok, error
  message   TEXT NOT NULL,
  synced_at TEXT NOT NULL
);

-- El coste no se guarda: se calcula, y así cambia solo al cambiar un precio.
-- Si falta un precio, el coste es NULL en vez de salir más barato de lo real.

DROP VIEW IF EXISTS v_pl_monthly;
DROP VIEW IF EXISTS v_product_cost;
DROP VIEW IF EXISTS v_base_recipe_cost;

CREATE VIEW v_base_recipe_cost AS
SELECT
  CASE WHEN COUNT(*) = COUNT(i.current_price)
    THEN SUM(rb.quantity_grams / 1000.0 * i.current_price)
  END AS unit_cost
FROM recipe_base rb
JOIN ingredients i ON i.id = rb.ingredient_id;

CREATE VIEW v_product_cost AS
WITH lines AS (
  SELECT
    r.product_id,
    CASE
      WHEN r.uses_base_recipe THEN r.quantity * (SELECT unit_cost FROM v_base_recipe_cost)
      WHEN r.unit IN ('g', 'ml') THEN r.quantity / 1000.0 * i.current_price
      ELSE r.quantity * i.current_price
    END AS cost
  FROM recipes r
  LEFT JOIN ingredients i ON i.id = r.ingredient_id
)
SELECT
  product_id,
  CASE WHEN COUNT(*) = COUNT(cost) THEN SUM(cost) END AS unit_cost
FROM lines
GROUP BY product_id;

-- uncosted_revenue son las ventas de productos sin coste conocido. El panel
-- avisa cuando hay alguna, porque ese mes el margen sale más alto de lo real.
CREATE VIEW v_pl_monthly AS
SELECT
  substr(s.sale_date, 1, 7) AS month,
  SUM(s.total_price) AS revenue,
  COALESCE(SUM(s.quantity * vc.unit_cost), 0) AS cogs,
  SUM(CASE WHEN vc.unit_cost IS NULL THEN s.total_price ELSE 0 END) AS uncosted_revenue
FROM sales s
LEFT JOIN v_product_cost vc ON vc.product_id = s.product_id
GROUP BY month;
