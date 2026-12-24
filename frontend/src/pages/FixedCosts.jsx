import { Copy, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { NumberField, PageHeader, Select, Stat } from '../components/ui'
import { COST_CATEGORIES } from '../components/PLBreakdown'
import { monthLabel, nextMonth } from '../lib/data'
import { addCost, copyCosts, removeCost, updateCost } from '../lib/edits'
import { exactEuros } from '../lib/format'

const OPTIONS = Object.entries(COST_CATEGORIES)
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0)

export default function FixedCosts({ data, edit }) {
  const current = data.months.at(-1).month
  const months = [...data.months.map((m) => m.month), nextMonth(current)]
  const [period, setPeriod] = useState(current)
  const rows = data.fixedCosts.filter((c) => c.period === period)
  const previous = months[months.indexOf(period) - 1]

  return (
    <div className="space-y-6">
      <PageHeader title="Gastos fijos" sub="Lo que se paga cada mes, se venda lo que se venda">
        <Select label="Mes" value={period} onChange={setPeriod} options={months.toReversed().map((m) => [m, monthLabel(m)])} />
      </PageHeader>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {OPTIONS.map(([category, label]) => (
          <Stat key={category} label={label} value={exactEuros(sum(rows.filter((c) => c.category === category), 'amount'))} sub="sin IVA" />
        ))}
      </div>

      {rows.length === 0 && previous && (
        <div className="card p-6 flex flex-wrap items-center justify-between gap-3 text-sm">
          <p>{monthLabel(period)} todavía no tiene gastos.</p>
          <button className="field focus-ring flex items-center gap-2 font-semibold" onClick={() => edit(copyCosts(previous, period))}>
            <Copy size={14} aria-hidden="true" /> Copiar los de {monthLabel(previous)}
          </button>
        </div>
      )}

      <div className="card relative overflow-x-auto" tabIndex={0} role="region" aria-label="Gastos fijos del mes">
        <table className="w-full text-sm whitespace-nowrap">
          <thead>
            <tr style={{ color: 'var(--text-secondary)' }}>
              <th scope="col" className="text-left font-medium px-4 py-3">Concepto</th>
              <th scope="col" className="text-left font-medium px-4">Categoría</th>
              <th scope="col" className="text-right font-medium px-4">Sin IVA</th>
              <th scope="col" className="text-right font-medium px-4">Con IVA</th>
              <th><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} style={{ borderTop: '1px solid var(--border-light)' }}>
                <th scope="row" className="text-left font-medium px-4 py-2">{c.concept}</th>
                <td className="px-4"><Select label={`Categoría de ${c.concept}`} value={c.category} onChange={(category) => edit(updateCost(c.id, { category }))} options={OPTIONS} /></td>
                <td className="text-right px-4"><NumberField label={`${c.concept} sin IVA`} value={c.amount} onSave={(amount) => edit(updateCost(c.id, { amount }))} suffix="€" /></td>
                <td className="text-right px-4"><NumberField label={`${c.concept} con IVA`} value={c.withVat} onSave={(withVat) => edit(updateCost(c.id, { withVat }))} suffix="€" /></td>
                <td className="px-4 text-right">
                  <button className="focus-ring p-2" aria-label={`Borrar ${c.concept}`} onClick={() => edit(removeCost(c.id))}><Trash2 size={15} aria-hidden="true" /></button>
                </td>
              </tr>
            ))}
            <NewCost key={period} onAdd={(cost) => edit(addCost({ ...cost, period }))} />
          </tbody>
          <tfoot>
            <tr className="font-bold" style={{ borderTop: '2px solid var(--border)' }}>
              <th scope="row" colSpan={2} className="text-left px-4 py-3">Total</th>
              <td className="text-right px-4 tabular-nums">{exactEuros(sum(rows, 'amount'))}</td>
              <td className="text-right px-4 tabular-nums">{exactEuros(sum(rows, 'withVat'))}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}

const EMPTY = { concept: '', category: 'otros', amount: null, withVat: null }

function NewCost({ onAdd }) {
  const [cost, setCost] = useState(EMPTY)
  const set = (changes) => setCost((c) => ({ ...c, ...changes }))
  const ready = cost.concept.trim() && cost.amount !== null

  return (
    <tr style={{ borderTop: '1px solid var(--border-light)', background: 'var(--bg-app)' }}>
      <td className="px-4 py-2"><input className="field w-full min-w-40" placeholder="Nuevo gasto" aria-label="Concepto del nuevo gasto" value={cost.concept} onChange={(e) => set({ concept: e.target.value })} /></td>
      <td className="px-4"><Select label="Categoría del nuevo gasto" value={cost.category} onChange={(category) => set({ category })} options={OPTIONS} /></td>
      <td className="text-right px-4"><NumberField label="Nuevo gasto sin IVA" value={cost.amount} onSave={(amount) => set({ amount })} suffix="€" /></td>
      <td className="text-right px-4"><NumberField label="Nuevo gasto con IVA" value={cost.withVat} onSave={(withVat) => set({ withVat })} suffix="€" /></td>
      <td className="px-4 text-right">
        <button
          className="focus-ring p-2 disabled:opacity-40"
          aria-label="Añadir gasto"
          disabled={!ready}
          onClick={() => {
            onAdd({ ...cost, concept: cost.concept.trim(), withVat: cost.withVat ?? cost.amount })
            setCost(EMPTY)
          }}
        >
          <Plus size={16} aria-hidden="true" />
        </button>
      </td>
    </tr>
  )
}
