import { useState } from 'react'
import MarginChart from '../components/MarginChart'
import PLBreakdown from '../components/PLBreakdown'
import PLSummaryCard from '../components/PLSummaryCard'
import SyncStatus from '../components/SyncStatus'
import TopProductsTable from '../components/TopProductsTable'
import { euros } from '../lib/format'

export default function Dashboard({ data }) {
  const { months, weeks, fixedCosts, productSales, sync } = data
  // Se compara el último mes cerrado: el que está en curso siempre parecería una caída.
  const closed = months.filter((m) => !m.isCurrent)
  const [latest, previous] = [closed.at(-1), closed.at(-2)]
  const [selected, setSelected] = useState(latest.month)
  const pl = months.find((m) => m.month === selected)

  const change = (field) => ((latest[field] - previous[field]) / previous[field]) * 100

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Resumen de {latest.label}</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
          Último mes cerrado, sin IVA, comparado con {previous.label}
        </p>
      </div>

      {pl.uncosted > 0 && (
        <p className="card-sm p-4 text-sm" role="status">
          En {pl.label} hay {euros(pl.uncosted)} de ventas de productos sin coste conocido, así que el margen real es menor.
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <PLSummaryCard label="Ingresos" value={latest.revenue} change={change('revenue')} theme="revenue" />
        <PLSummaryCard label="Coste de producto" value={latest.cogs} change={change('cogs')} theme="cogs" lowerIsBetter />
        <PLSummaryCard label="Margen bruto" value={latest.margin} change={change('margin')} theme="margin" />
        <PLSummaryCard
          label="Margen bruto %"
          value={latest.marginPct}
          change={latest.marginPct - previous.marginPct}
          theme="marginPct"
          isPercent
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 min-w-0">
          <MarginChart months={months} weeks={weeks} />
        </div>
        <SyncStatus sync={sync} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <PLBreakdown pl={pl} fixedCosts={fixedCosts.filter((c) => c.period === selected)} months={months} onMonthChange={setSelected} />
        <TopProductsTable products={productSales.filter((p) => p.month === selected).slice(0, 8)} period={pl.label} />
      </div>
    </div>
  )
}
