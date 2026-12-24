// Cambios que se hacen desde el panel. En la demo solo viven en la memoria del
// navegador: cada función recibe los datos (en céntimos) y devuelve una copia.

const cents = (euros) => Math.round(euros * 100)
const replace = (list, matches, changes) => list.map((item) => (matches(item) ? { ...item, ...changes } : item))

export const setPrice = (id, euros) => (raw) => ({
  ...raw,
  // Sin redondear: el precio por unidad de compra puede llevar fracciones de céntimo
  ingredients: replace(raw.ingredients, (i) => i.id === id, { price: euros * 100, date: null }),
})

export const setDough = (id, quantity) => (raw) => ({
  ...raw,
  dough: replace(raw.dough, (line) => line.id === id, { quantity }),
})

/** Asigna un ingrediente a todas las líneas en las que el proveedor usa ese nombre. */
export const mapDescription = (supplier, description, ingredient) => (raw) => ({
  ...raw,
  purchases: replace(raw.purchases, (p) => p.supplier === supplier && p.description === description, { ingredient }),
})

const nextId = (rows) => Math.max(0, ...rows.map((row) => row.id)) + 1

export const addCost = ({ amount, withVat, ...cost }) => (raw) => ({
  ...raw,
  fixedCosts: [...raw.fixedCosts, { ...cost, id: nextId(raw.fixedCosts), amount: cents(amount), withVat: cents(withVat) }],
})

export const updateCost = (id, { amount, withVat, ...changes }) => (raw) => ({
  ...raw,
  fixedCosts: replace(raw.fixedCosts, (c) => c.id === id, {
    ...changes,
    ...(amount !== undefined && { amount: cents(amount) }),
    ...(withVat !== undefined && { withVat: cents(withVat) }),
  }),
})

export const removeCost = (id) => (raw) => ({ ...raw, fixedCosts: raw.fixedCosts.filter((c) => c.id !== id) })

export const copyCosts = (from, to) => (raw) => {
  const first = nextId(raw.fixedCosts)
  const copies = raw.fixedCosts.filter((c) => c.period === from).map((c, i) => ({ ...c, id: first + i, period: to }))
  return { ...raw, fixedCosts: [...raw.fixedCosts, ...copies] }
}
