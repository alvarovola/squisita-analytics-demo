import assert from 'node:assert/strict'
import test from 'node:test'
import { bankMonths, runningBalance } from '../src/lib/bank.js'
import { nextMonth, shape } from '../src/lib/data.js'
import { copyCosts, mapDescription, setDough, setPrice } from '../src/lib/edits.js'
import { byWeek, byWeekday, pairs, resolvePeriod, unusualDays } from '../src/lib/sales.js'

const ticket = (date, total, names = ['Margarita']) => ({
  date, total, lines: names.map((name) => ({ name, category: 'pizza', units: 1, revenue: total / names.length })),
})

// Masa: 200 g de harina a 1 €/kg. Pizza: masa y 100 g de queso a 10 €/kg.
const raw = {
  currentMonth: '2026-12',
  monthly: [{ month: '2026-11', revenue: 2000, cogs: 240, uncosted_revenue: 0 }],
  weekly: [],
  productSales: [{ month: '2026-11', id: 'pizza', name: 'Pizza', units: 2, revenue: 2000 }],
  products: [{ id: 'pizza', name: 'Pizza', category: 'pizza', price: 1000, cost: 120 }],
  tickets: [],
  ingredients: [{ id: 'harina', name: 'Harina', price: 100 }, { id: 'queso', name: 'Queso', price: 1000 }],
  dough: [{ id: 'harina', quantity: 200 }],
  recipes: [
    { product: 'pizza', ingredient: null, quantity: 1, unit: 'ud' },
    { product: 'pizza', ingredient: 'queso', quantity: 100, unit: 'g' },
  ],
  purchases: [
    { supplier: 'A', invoice: '1', line: 0, description: 'QUESO', ingredient: null, price: 1, total: 1 },
    { supplier: 'B', invoice: '1', line: 0, description: 'QUESO', ingredient: null, price: 1, total: 1 },
  ],
  fixedCosts: [{ id: 1, period: '2026-11', concept: 'Alquiler', category: 'alquiler', amount: 1000, withVat: 1210 }],
  bank: [],
}

test('el coste sin editar coincide con el de la base de datos', () => {
  const { products, months } = shape(raw)
  assert.equal(products[0].cost, 1.2)
  assert.equal(months[0].cogs, 2.4)
})

test('editar un precio o la masa cambia el producto y el coste del mes', () => {
  assert.equal(shape(setPrice('queso', 20)(raw)).months[0].cogs, 4.4)
  assert.equal(shape(setDough('harina', 400)(raw)).products[0].cost, 1.4)
})

test('asignar un nombre no toca a otro proveedor', () => {
  const { purchases } = mapDescription('A', 'QUESO', 'queso')(raw)
  assert.deepEqual(purchases.map((p) => p.ingredient), ['queso', null])
})

test('copiar gastos deja el mes original y crea ids nuevos', () => {
  const { fixedCosts } = copyCosts('2026-11', nextMonth('2026-11'))(raw)
  assert.deepEqual(fixedCosts.map((c) => [c.id, c.period]), [[1, '2026-11'], [2, '2026-12']])
  assert.equal(nextMonth('2026-12'), '2027-01')
})

test('los periodos se comparan con otro igual de largo', () => {
  assert.deepEqual(resolvePeriod('7', '2027-01-03'), {
    from: '2026-12-28', to: '2027-01-03', previousFrom: '2026-12-21', previousTo: '2026-12-27',
  })
  assert.equal(resolvePeriod('month', '2026-12-22').from, '2026-11-01')
  assert.equal(resolvePeriod('month', '2026-11-30').to, '2026-11-30')
})

test('solo cuentan las semanas enteras, en orden al cambiar de año', () => {
  const tickets = [ticket('2026-12-25', 5), ticket('2026-12-29', 10), ticket('2027-01-03', 10), ticket('2027-01-05', 20)]
  assert.deepEqual(byWeek(tickets, '2026-12-23', '2027-01-10').map((w) => [w.id, w.revenue]), [['2026-12-28', 20], ['2027-01-04', 20]])
})

test('la media por día de la semana no cuenta los días cerrados', () => {
  const [monday, tuesday] = byWeekday([ticket('2026-12-01', 10), ticket('2026-12-08', 30)])
  assert.equal(monday.revenue, 0)
  assert.equal(tuesday.revenue, 20)
})

test('un día es raro comparado con otros como él', () => {
  const tuesdays = ['2026-11-03', '2026-11-10', '2026-11-17', '2026-11-24'].map((day) => ticket(day, 100))
  const saturday = ticket('2026-11-28', 500)
  const found = unusualDays([...tuesdays, saturday, ticket('2026-12-01', 200)], '2026-11-01', '2026-12-01')
  assert.deepEqual(found.map((d) => d.id), ['2026-12-01'])
})

test('las parejas cuentan una vez por ticket y sin importar el orden', () => {
  assert.deepEqual(pairs([ticket('2026-12-01', 1, ['B', 'A']), ticket('2026-12-01', 1, ['A', 'B', 'A'])]), [{ name: 'A + B', count: 2 }])
})

test('el banco suma por mes y acumula por día', () => {
  const rows = [{ date: '2026-11-30', amount: 100 }, { date: '2026-12-01', amount: -30 }, { date: '2026-12-01', amount: 5 }]
  assert.deepEqual(bankMonths(rows).map((m) => m.balance), [100, -25])
  assert.deepEqual(runningBalance(rows), [{ date: '2026-11-30', balance: 100 }, { date: '2026-12-01', balance: 75 }])
})
