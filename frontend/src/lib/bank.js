// Análisis de los movimientos del banco: { date, bank, description, category, amount }.

const sum = (rows) => rows.reduce((total, row) => total + row.amount, 0)
// Restar de cero evita que un gasto vacío salga como "-0"
const spentIn = (rows) => 0 - sum(rows)

export function bankTotals(rows) {
  const income = sum(rows.filter((r) => r.amount > 0))
  const spent = spentIn(rows.filter((r) => r.amount < 0))
  return { income, spent, balance: income - spent }
}

export function bankMonths(rows) {
  return [...new Set(rows.map((r) => r.date.slice(0, 7)))].sort()
    .map((month) => ({ month, ...bankTotals(rows.filter((r) => r.date.startsWith(month))) }))
}

/** Saldo acumulado al final de cada día, partiendo de cero. */
export function runningBalance(rows) {
  const days = new Map()
  let balance = 0
  for (const row of rows.toSorted((a, b) => a.date.localeCompare(b.date))) {
    balance += row.amount
    days.set(row.date, balance)
  }
  return [...days].map(([date, value]) => ({ date, balance: value }))
}

/** Gasto por categoría. `closed` son los meses cerrados, que son los que se comparan. */
export function spendingByCategory(rows, closed) {
  const expenses = rows.filter((r) => r.amount < 0)
  const total = spentIn(expenses)
  return [...new Set(expenses.map((r) => r.category))]
    .map((category) => {
      const own = expenses.filter((r) => r.category === category)
      const spent = spentIn(own)
      const months = closed.map((month) => spentIn(own.filter((r) => r.date.startsWith(month))))
      return {
        category,
        spent,
        share: (spent / total) * 100,
        average: months.reduce((a, b) => a + b, 0) / months.length,
        latest: months.at(-1),
      }
    })
    .sort((a, b) => b.spent - a.spent)
}
