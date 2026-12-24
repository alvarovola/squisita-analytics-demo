// Da forma a datos.json para el panel. En el JSON los importes van en céntimos;
// de aquí salen en euros.

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export async function loadData() {
  const response = await fetch('./datos.json')
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

export function monthLabel(month) {
  const [year, number] = month.split('-')
  return `${MONTHS[number - 1]} ${year}`
}

export function nextMonth(month) {
  const [year, number] = month.split('-').map(Number)
  return number === 12 ? `${year + 1}-01` : `${year}-${String(number + 1).padStart(2, '0')}`
}

const isLiquidOrWeight = (unit) => unit === 'g' || unit === 'ml'

/**
 * El mismo cálculo que v_product_cost, en céntimos. Se repite aquí para que el
 * coste cambie al editar un precio o la masa desde el panel.
 */
export function recipeCosts(raw) {
  const prices = new Map(raw.ingredients.map((i) => [i.id, i.price]))
  const times = (amount, price) => (price === null || price === undefined ? null : amount * price)
  const sum = (costs) => (costs.includes(null) ? null : costs.reduce((a, b) => a + b, 0))

  const dough = sum(raw.dough.map((line) => times(line.quantity / 1000, prices.get(line.id))))
  const lines = {}
  for (const { product, ingredient, quantity, unit } of raw.recipes) {
    const cost = ingredient === null
      ? times(quantity, dough)
      : times(isLiquidOrWeight(unit) ? quantity / 1000 : quantity, prices.get(ingredient))
    ;(lines[product] ??= []).push({ ingredient, quantity, unit, cost })
  }
  const products = Object.fromEntries(Object.entries(lines).map(([id, list]) => [id, sum(list.map((l) => l.cost))]))
  return { dough, lines, products }
}

export function shape(raw) {
  const costs = recipeCosts(raw)
  const names = new Map(raw.ingredients.map((i) => [i.id, i.name]))
  const originalCost = new Map(raw.products.map((p) => [p.id, p.cost]))
  const euros = (cents) => (cents === null ? null : cents / 100)

  // Lo que cambia el coste de cada mes por lo que se haya editado en el panel
  const adjustment = {}
  for (const { month, id, units } of raw.productSales) {
    const difference = (costs.products[id] ?? 0) - (originalCost.get(id) ?? 0)
    adjustment[month] = (adjustment[month] ?? 0) + units * difference
  }

  const products = raw.products.map(({ price, id, ...product }) => {
    const cost = costs.products[id] ?? null
    const lines = (costs.lines[id] ?? []).map((line) => ({
      ...line,
      name: line.ingredient === null ? 'Masa' : names.get(line.ingredient),
      cost: euros(line.cost),
    }))
    return {
      ...product,
      id,
      lines,
      isResold: lines.length === 1,
      price: euros(price),
      cost: euros(cost),
      margin: cost === null ? null : euros(price - cost),
      marginPct: cost === null ? null : ((price - cost) / price) * 100,
    }
  })
  const categories = new Map(raw.products.map((p) => [p.name, p.category]))

  return {
    months: raw.monthly.map((row) => {
      const isCurrent = row.month === raw.currentMonth
      const revenue = euros(row.revenue)
      const cogs = euros(row.cogs + (adjustment[row.month] ?? 0))
      return {
        month: row.month,
        period: monthLabel(row.month).slice(0, 3) + (isCurrent ? '*' : ''),
        label: monthLabel(row.month) + (isCurrent ? ' (en curso)' : ''),
        isCurrent,
        revenue,
        cogs,
        margin: revenue - cogs,
        marginPct: ((revenue - cogs) / revenue) * 100,
        uncosted: euros(row.uncosted_revenue),
      }
    }),
    weeks: raw.weekly.slice(-8).map((row) => ({
      period: new Date(row.monday).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
      revenue: euros(row.revenue),
    })),
    productSales: raw.productSales.map((row) => ({ ...row, revenue: euros(row.revenue) })),
    products,
    tickets: raw.tickets.map(([date, lines]) => ({
      date,
      total: euros(lines.reduce((total, line) => total + line[2], 0)),
      lines: lines.map(([name, units, total]) => ({
        name, units, revenue: euros(total), category: categories.get(name) ?? 'sin categoría',
      })),
    })),
    ingredients: raw.ingredients.map((i) => ({ ...i, price: euros(i.price) })),
    dough: raw.dough.map((line) => {
      const { name, price } = raw.ingredients.find((i) => i.id === line.id)
      return { ...line, name, cost: price === null ? null : (line.quantity / 1000) * euros(price) }
    }),
    doughCost: euros(costs.dough),
    purchases: raw.purchases.map((row) => ({
      ...row,
      id: `${row.supplier}-${row.invoice}-${row.line}`,
      ingredientName: names.get(row.ingredient) ?? null,
      price: euros(row.price),
      total: euros(row.total),
    })),
    fixedCosts: raw.fixedCosts.map((row) => ({ ...row, amount: euros(row.amount), withVat: euros(row.withVat) })),
    bank: raw.bank.map((row) => ({ ...row, amount: euros(row.amount) })),
    sync: raw.sync,
  }
}
