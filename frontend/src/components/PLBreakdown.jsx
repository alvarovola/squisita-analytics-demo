import { euros, oneDecimal } from '../lib/format'

export const COST_CATEGORIES = { alquiler: 'Alquiler', personal: 'Personal', suministros: 'Suministros', otros: 'Otros' }

const percent = (n) => `${oneDecimal(n * 100)} %`

function Row({ label, amount, revenue, color, bold, indent }) {
  const share = Math.abs(amount) / revenue
  return (
    <tr className={bold ? 'font-semibold' : ''} style={{ borderTop: indent ? undefined : '1px solid var(--border-light)' }}>
      <th scope="row" className={`text-left py-2 ${bold ? 'font-semibold' : 'font-normal'} ${indent ? 'pl-4 text-xs' : ''}`}>{label}</th>
      <td className="hidden sm:table-cell w-24">
        <div className="h-1.5 rounded-full" style={{ background: 'var(--border-light)' }}>
          <div className="h-full rounded-full" style={{ width: `${Math.min(share, 1) * 100}%`, background: color }} />
        </div>
      </td>
      <td className="w-16 text-right text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>{percent(share)}</td>
      <td className={`w-24 text-right tabular-nums ${indent ? 'text-xs' : ''}`}>{euros(amount)}</td>
    </tr>
  )
}

export default function PLBreakdown({ pl, fixedCosts, months, onMonthChange }) {
  const sum = (costs) => costs.reduce((total, cost) => total + cost.amount, 0)
  const totalOf = (category) => sum(fixedCosts.filter((cost) => cost.category === category))
  const fixedTotal = sum(fixedCosts)
  const net = pl.margin - fixedTotal
  const row = { revenue: pl.revenue }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="font-bold tracking-tight">Cuenta de resultados</h2>
        <select className="field" aria-label="Mes" value={pl.month} onChange={(e) => onMonthChange(e.target.value)}>
          {months.toReversed().map((m) => <option key={m.month} value={m.month}>{m.label}</option>)}
        </select>
      </div>

      <table className="w-full text-sm">
        <tbody>
          <Row {...row} label="Ingresos" amount={pl.revenue} color="#257de0" bold />
          <Row {...row} label="Coste de producto" amount={-pl.cogs} color="#f47230" />
          <Row {...row} label="Margen bruto" amount={pl.margin} color="#008a17" bold />
          <Row {...row} label="Gastos fijos" amount={-fixedTotal} color="#8B7D6B" />
          {Object.entries(COST_CATEGORIES).map(([category, label]) => (
            <Row {...row} key={category} label={label} amount={-totalOf(category)} color="#C8C0B0" indent />
          ))}
        </tbody>
      </table>

      <div
        className="rounded-xl px-4 py-3 mt-3 flex items-end justify-between"
        style={net >= 0 ? { background: 'rgba(74,124,89,0.12)', color: '#2D5C3C' } : { background: 'rgba(204,0,0,0.08)', color: '#990000' }}
      >
        <p>
          <span className="text-sm font-medium block">Resultado</span>
          <span className="text-2xl font-bold">{euros(net)}</span>
        </p>
        <p className="text-sm">{percent(net / pl.revenue)} de los ingresos</p>
      </div>
      {pl.isCurrent && (
        <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
          El mes no ha terminado: los gastos fijos son los del mes entero y las ventas, las que hay hasta ahora.
        </p>
      )}
    </div>
  )
}
