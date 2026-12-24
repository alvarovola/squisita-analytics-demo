import { ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'
import { signed } from '../lib/format'

const muted = { color: 'var(--text-secondary)' }

export function PageHeader({ title, sub, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm mt-0.5" style={muted}>{sub}</p>
      </div>
      {children}
    </div>
  )
}

export function Card({ title, sub, actions, children, className = '' }) {
  return (
    <section className={`card p-5 min-w-0 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-bold tracking-tight">{title}</h2>
          {sub && <p className="text-xs mt-0.5" style={muted}>{sub}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}

/** Botones para elegir una opción. `options` es [[valor, texto], ...]. */
export function Toggle({ label, options, value, onChange }) {
  return (
    <div className="flex flex-wrap rounded-lg p-0.5" style={{ background: 'var(--border-light)' }} role="group" aria-label={label}>
      {options.map(([option, text]) => (
        <button
          key={option}
          onClick={() => onChange(option)}
          aria-pressed={value === option}
          className={`focus-ring text-xs font-semibold px-3 py-1.5 rounded-md ${value === option ? 'bg-white shadow-sm' : ''}`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

export function Tabs({ label, tabs, value, onChange }) {
  return (
    <div className="flex overflow-x-auto" style={{ borderBottom: '1px solid var(--border)' }} role="group" aria-label={label}>
      {tabs.map(([id, text, count]) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          aria-pressed={value === id}
          className="focus-ring px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2"
          style={value === id ? { borderColor: 'var(--accent)', color: 'var(--accent-dark)' } : { borderColor: 'transparent', ...muted }}
        >
          {text}
          {count > 0 && <span className="badge ml-2" style={{ background: 'rgba(217,119,6,0.14)', color: '#7c3a06' }}>{count}</span>}
        </button>
      ))}
    </div>
  )
}

export function ChangeBadge({ value, lowerIsBetter }) {
  if (value === null) return <span className="text-xs" style={muted}>Sin comparación</span>
  const rounded = Math.round(value * 10) / 10
  const style = rounded === 0
    ? { background: 'var(--border-light)', ...muted }
    : rounded > 0 === !lowerIsBetter
      ? { background: 'rgba(74,124,89,0.14)', color: '#2D5C3C' }
      : { background: 'rgba(204,0,0,0.1)', color: '#990000' }
  return <span className="badge tabular-nums" style={style}>{signed(rounded)} %</span>
}

export function MarginBadge({ pct }) {
  if (pct === null) return 'Sin datos'
  const style =
    pct >= 75 ? { background: 'rgba(74,124,89,0.14)', color: '#2D5C3C' }
    : pct >= 65 ? { background: 'rgba(217,119,6,0.14)', color: '#7c3a06' }
    : { background: 'rgba(204,0,0,0.1)', color: '#990000' }
  return <span className="badge tabular-nums" style={style}>{signed(pct).replace('+', '')} %</span>
}

export function Stat({ label, value, sub, children }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-medium" style={muted}>{label}</p>
      <p className="text-xl font-bold tracking-tight mt-1 mb-1">{value}</p>
      {children}
      {sub && <p className="text-xs" style={muted}>{sub}</p>}
    </div>
  )
}

/** Barra horizontal para comparar una fila con la mayor. */
export function Meter({ value, max }) {
  return (
    <div className="mt-1.5 h-1.5 rounded-full" style={{ background: 'var(--border-light)' }}>
      <div className="h-full rounded-full" style={{ width: `${(value / max) * 100}%`, background: 'var(--accent)' }} />
    </div>
  )
}

export function Search({ label, value, onChange }) {
  return <input type="search" className="field w-full sm:w-56" placeholder={label} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
}

export function Select({ label, value, onChange, options }) {
  return (
    <select className="field" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([option, text]) => <option key={option} value={option}>{text}</option>)}
    </select>
  )
}

/** Número editable: se guarda al salir o con Intro. Lo que no sea un número positivo se descarta. */
export function NumberField({ label, value, onSave, decimals = 2, suffix }) {
  const shown = value === null ? '' : value.toLocaleString('es-ES', { maximumFractionDigits: decimals, useGrouping: false })
  const [draft, setDraft] = useState(null)

  function save() {
    if (draft !== null && draft !== shown) {
      const number = Number(draft.replace(',', '.'))
      if (draft.trim() && number > 0 && Number.isFinite(number)) onSave(number)
    }
    setDraft(null)
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      <input
        className="field w-24 text-right tabular-nums"
        style={{ paddingBlock: '0.3rem' }}
        inputMode="decimal"
        aria-label={label}
        value={draft ?? shown}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      {suffix}
    </span>
  )
}

const PAGE = 50

/**
 * Tabla ordenable. Cada columna es { key, label, render?, left?, fixed? }:
 * `left` alinea a la izquierda y `fixed` quita la ordenación.
 */
export function DataTable({ label, columns, rows, initialSort = null, rowKey = 'id' }) {
  const [sort, setSort] = useState(initialSort)
  const [limit, setLimit] = useState(PAGE)

  // Lo que no tiene dato va siempre al final.
  const sorted = !sort ? rows : rows.toSorted((a, b) => {
    const [x, y] = [a[sort.key], b[sort.key]]
    if (x === null || y === null) return (x === null) - (y === null)
    return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sort.direction
  })
  const toggle = (key) => setSort((s) => ({ key, direction: s?.key === key ? -s.direction : 1 }))
  const Arrow = sort?.direction === 1 ? ChevronUp : ChevronDown

  if (rows.length === 0) return <p className="card p-8 text-center text-sm" style={muted}>No hay nada que mostrar.</p>

  return (
    <div className="card relative overflow-x-auto" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full text-sm whitespace-nowrap">
        <thead>
          <tr style={muted}>
            {columns.map(({ key, label: text, left, fixed }) => (
              <th
                key={key}
                scope="col"
                className={`font-medium px-4 py-3 ${left ? 'text-left' : 'text-right'}`}
                aria-sort={sort?.key !== key ? undefined : sort.direction === 1 ? 'ascending' : 'descending'}
              >
                {fixed ? text : (
                  <button onClick={() => toggle(key)} className={`focus-ring inline-flex items-center gap-1 font-medium ${left ? '' : 'flex-row-reverse'}`}>
                    {text}
                    {sort?.key === key && <Arrow size={13} aria-hidden="true" />}
                  </button>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.slice(0, limit).map((row) => (
            <tr key={row[rowKey]} style={{ borderTop: '1px solid var(--border-light)' }}>
              {columns.map(({ key, render, left }, i) => {
                const Cell = i === 0 ? 'th' : 'td'
                return (
                  <Cell key={key} scope={i === 0 ? 'row' : undefined} className={`px-4 py-2.5 ${left ? 'text-left' : 'text-right tabular-nums'} ${i === 0 ? 'font-medium' : ''}`}>
                    {render ? render(row) : row[key]}
                  </Cell>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > limit && (
        <button onClick={() => setLimit(limit + PAGE * 4)} className="focus-ring w-full py-3 text-sm font-semibold" style={{ borderTop: '1px solid var(--border-light)', color: 'var(--accent-dark)' }}>
          Ver más ({rows.length - limit} restantes)
        </button>
      )}
    </div>
  )
}
