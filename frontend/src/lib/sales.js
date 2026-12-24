// Análisis de ventas. Funciones puras sobre los tickets: { date, total, lines }.

export const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

const DAY = 86_400_000
const toDate = (day) => new Date(`${day}T00:00:00Z`)
export const addDays = (day, n) => new Date(toDate(day).getTime() + n * DAY).toISOString().slice(0, 10)
export const weekday = (day) => (toDate(day).getUTCDay() + 6) % 7
const mondayOf = (day) => addDays(day, -weekday(day))
const sum = (list, value) => list.reduce((total, item) => total + value(item), 0)
export const change = (now, before) => (before > 0 ? ((now - before) / before) * 100 : null)

/** Rango elegido y el anterior de la misma duración, ambos incluidos. */
export function resolvePeriod(key, lastDay) {
  if (key === 'month') {
    const to = lastDay === endOfMonth(lastDay) ? lastDay : addDays(`${lastDay.slice(0, 7)}-01`, -1)
    const from = `${to.slice(0, 7)}-01`
    const previousTo = addDays(from, -1)
    return { from, to, previousFrom: `${previousTo.slice(0, 7)}-01`, previousTo }
  }
  const days = Number(key)
  const from = addDays(lastDay, 1 - days)
  return { from, to: lastDay, previousFrom: addDays(from, -days), previousTo: addDays(from, -1) }
}

function endOfMonth(day) {
  const [year, month] = day.split('-').map(Number)
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10)
}

export const between = (tickets, from, to) => tickets.filter((t) => t.date >= from && t.date <= to)

export function totals(tickets) {
  const revenue = sum(tickets, (t) => t.total)
  const units = sum(tickets, (t) => sum(t.lines, (l) => l.units))
  return { revenue, units, tickets: tickets.length, average: tickets.length ? revenue / tickets.length : 0 }
}

function groupLines(tickets, key) {
  const groups = new Map()
  for (const ticket of tickets) {
    const seen = new Set()
    for (const line of ticket.lines) {
      const name = line[key]
      if (!groups.has(name)) groups.set(name, { name, category: line.category, units: 0, revenue: 0, tickets: 0 })
      const group = groups.get(name)
      group.units += line.units
      group.revenue += line.revenue
      if (!seen.has(name)) group.tickets += 1
      seen.add(name)
    }
  }
  const total = sum([...groups.values()], (g) => g.revenue)
  return [...groups.values()]
    .map((g) => ({ ...g, share: (g.revenue / total) * 100 }))
    .sort((a, b) => b.revenue - a.revenue)
}

export const byProduct = (tickets) => groupLines(tickets, 'name')
export const byCategory = (tickets) => groupLines(tickets, 'category')

function groupTickets(tickets, key) {
  const groups = new Map()
  for (const ticket of tickets) {
    const id = key(ticket.date)
    if (!groups.has(id)) groups.set(id, { id, revenue: 0, tickets: 0 })
    groups.get(id).revenue += ticket.total
    groups.get(id).tickets += 1
  }
  return [...groups.values()].sort((a, b) => a.id.localeCompare(b.id))
}

export const byDay = (tickets) => groupTickets(tickets, (day) => day)

/** Solo semanas enteras dentro del rango: una semana a medias parecería una caída. */
export const byWeek = (tickets, from, to) =>
  groupTickets(tickets, mondayOf).filter(({ id }) => id >= from && addDays(id, 6) <= to)

/** Media por día abierto, para que no gane el día que más veces cae en el periodo. */
export function byWeekday(tickets) {
  const days = byDay(tickets)
  return WEEKDAYS.map((label, i) => {
    const matching = days.filter((d) => weekday(d.id) === i)
    return { label, days: matching.length, revenue: matching.length ? sum(matching, (d) => d.revenue) / matching.length : 0 }
  })
}

/** Porcentaje acumulado de facturación, del producto que más vende al que menos. */
export function pareto(products) {
  let accumulated = 0
  return products.map((p) => ({ ...p, accumulated: (accumulated += p.share) }))
}

const median = (values) => {
  const sorted = values.toSorted((a, b) => a - b)
  const middle = sorted.length >> 1
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

export function quadrants(products) {
  const units = median(products.map((p) => p.units))
  const revenue = median(products.map((p) => p.revenue))
  const groups = { estrella: [], premium: [], gancho: [], debil: [] }
  for (const p of products) {
    const sellsMuch = p.units >= units
    const earnsMuch = p.revenue >= revenue
    groups[sellsMuch ? (earnsMuch ? 'estrella' : 'gancho') : earnsMuch ? 'premium' : 'debil'].push(p)
  }
  return groups
}

export function trends(current, previous) {
  const before = new Map(byProduct(previous).map((p) => [p.name, p.revenue]))
  return byProduct(current).map((p) => {
    const previousRevenue = before.get(p.name) ?? 0
    return { ...p, previousRevenue, change: change(p.revenue, previousRevenue) }
  })
}

/** Días que se apartan más de un 25 % de la media de ese mismo día de la semana. */
export function unusualDays(tickets, from, to) {
  const average = byWeekday(tickets)
  return byDay(between(tickets, from, to))
    .map((d) => ({ ...d, usual: average[weekday(d.id)].revenue }))
    .map((d) => ({ ...d, change: change(d.revenue, d.usual) }))
    .filter((d) => Math.abs(d.change) > 25)
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
}

export function pairs(tickets) {
  const counts = new Map()
  for (const ticket of tickets) {
    const names = [...new Set(ticket.lines.map((l) => l.name))].sort()
    names.forEach((a, i) => names.slice(i + 1).forEach((b) => {
      const pair = `${a} + ${b}`
      counts.set(pair, (counts.get(pair) ?? 0) + 1)
    }))
  }
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
}

const RANGES = [[0, 10], [10, 20], [20, 30], [30, 40], [40, 50], [50, Infinity]]

export function ticketSizes(tickets) {
  return RANGES.map(([min, max]) => ({
    label: max === Infinity ? `+${min} €` : `${min}-${max} €`,
    tickets: tickets.filter((t) => t.total >= min && t.total < max).length,
  }))
}

export const medianTicket = (tickets) => (tickets.length ? median(tickets.map((t) => t.total)) : 0)
