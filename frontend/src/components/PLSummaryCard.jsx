import { Minus, TrendingDown, TrendingUp } from 'lucide-react'
import { euros, oneDecimal, signed } from '../lib/format'

const TRENDS = {
  good:    { color: '#2D5C3C', background: 'rgba(74,124,89,0.12)' },
  bad:     { color: '#990000', background: 'rgba(204,0,0,0.08)' },
  neutral: { color: 'var(--text-secondary)', background: 'var(--border-light)' },
}

/** `change` es una variación en %, o en puntos si el valor ya es un porcentaje. */
export default function PLSummaryCard({ label, value, change, isPercent, lowerIsBetter }) {
  const rounded = Math.round(change * 10) / 10
  const Icon = rounded > 0 ? TrendingUp : rounded < 0 ? TrendingDown : Minus
  const trend = rounded === 0 ? 'neutral' : rounded > 0 === !lowerIsBetter ? 'good' : 'bad'

  return (
    <div className="card p-5 flex flex-col gap-3">
      <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>{label}</p>
      <p className="text-3xl font-semibold leading-none tracking-tight">
        {isPercent ? `${oneDecimal(value)} %` : euros(value)}
      </p>
      <span className="badge self-start" style={TRENDS[trend]}>
        <Icon size={11} aria-hidden="true" />
        {signed(rounded)} {isPercent ? 'puntos' : '%'}
      </span>
    </div>
  )
}
