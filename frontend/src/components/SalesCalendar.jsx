import { useState } from 'react'
import { monthLabel } from '../lib/data'
import { euros, longDay, units } from '../lib/format'
import { byDay, byProduct, WEEKDAYS, weekday } from '../lib/sales'
import { Card, Select } from './ui'

// Del día más flojo al más fuerte
const STEPS = [
  { background: '#FBE5E5', color: '#4A4035' },
  { background: '#F3B8B8', color: '#0A0A0A' },
  { background: '#E88080', color: '#0A0A0A' },
  { background: '#CC0000', color: '#ffffff' },
  { background: '#8A0000', color: '#ffffff' },
]

function daysOf(month) {
  const [year, number] = month.split('-').map(Number)
  const count = new Date(Date.UTC(year, number, 0)).getUTCDate()
  return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
}

export default function SalesCalendar({ tickets }) {
  const months = [...new Set(tickets.map((t) => t.date.slice(0, 7)))]
  const [month, setMonth] = useState(months.at(-1))
  const [selected, setSelected] = useState(null)

  const inMonth = tickets.filter((t) => t.date.startsWith(month))
  const sales = new Map(byDay(inMonth).map((d) => [d.id, d]))
  const max = Math.max(...[...sales.values()].map((d) => d.revenue))
  // Si no se ha elegido ninguno, se enseña el mejor día.
  const day = selected?.startsWith(month) ? selected : [...sales.values()].find((d) => d.revenue === max).id
  const products = byProduct(inMonth.filter((t) => t.date === day))

  return (
    <Card
      title="Actividad diaria"
      sub="Elige un día para ver qué se vendió"
      actions={<Select label="Mes" value={month} onChange={setMonth} options={months.toReversed().map((m) => [m, monthLabel(m)])} />}
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        <div className="grid grid-cols-7 gap-1.5 content-start text-center">
          {WEEKDAYS.map((name) => <span key={name} className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{name}</span>)}
          {daysOf(month).map((date, i) => {
            const sale = sales.get(date)
            const style = sale
              ? STEPS[Math.min(Math.floor((sale.revenue / max) * STEPS.length), STEPS.length - 1)]
              : { background: 'var(--bg-app)', color: 'var(--text-secondary)' }
            return (
              <button
                key={date}
                disabled={!sale}
                onClick={() => setSelected(date)}
                aria-pressed={date === day}
                aria-label={`${longDay(date)}: ${sale ? euros(sale.revenue) : 'sin ventas'}`}
                className="focus-ring h-14 rounded-lg text-xs"
                style={{
                  ...style,
                  gridColumnStart: i === 0 ? weekday(date) + 1 : undefined,
                  boxShadow: date === day ? '0 0 0 2px #fff, 0 0 0 4px #0A0A0A' : undefined,
                }}
              >
                <span className="font-bold block">{i + 1}</span>
                {sale && <span className="tabular-nums hidden sm:inline">{euros(sale.revenue)}</span>}
              </button>
            )
          })}
        </div>
        <div>
          <p className="text-sm first-letter:uppercase">{longDay(day)}</p>
          <p className="text-2xl font-bold">{euros(sales.get(day).revenue)}</p>
          <p className="text-xs mb-2" style={{ color: 'var(--text-secondary)' }}>{units(sales.get(day).tickets)} tickets</p>
          <table className="w-full text-sm">
            <tbody>
              {products.slice(0, 8).map((p) => (
                <tr key={p.name} style={{ borderTop: '1px solid var(--border-light)' }}>
                  <th scope="row" className="text-left font-normal py-1.5">{p.name}</th>
                  <td className="text-right tabular-nums">{units(p.units)}</td>
                  <td className="text-right tabular-nums font-semibold">{euros(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  )
}
