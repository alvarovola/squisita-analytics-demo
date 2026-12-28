import { useMemo, useState } from 'react'
import Chart from '../components/Chart'
import { Card, ChangeBadge, DataTable, Meter, PageHeader, Search, Select, Stat, Tabs } from '../components/ui'
import { bankMonths, bankTotals, runningBalance, spendingByCategory } from '../lib/bank'
import { monthLabel } from '../lib/data'
import { euros, exactEuros, fullDay, percent, shortDay, thousands, units } from '../lib/format'
import { change } from '../lib/sales'

const TABS = [['summary', 'Resumen'], ['categories', 'Categorías'], ['analysis', 'Análisis'], ['list', 'Movimientos']]
const CATEGORIES = {
  ventas: 'Ventas', proveedores: 'Proveedores', personal: 'Personal', alquiler: 'Alquiler', suministros: 'Suministros',
  servicios: 'Servicios', impuestos: 'Impuestos', financiacion: 'Financiación', bancario: 'Comisiones', otros: 'Otros',
}
const INCOME = { key: 'income', name: 'Entradas', color: '#257de0' }
const SPENT = { key: 'spent', name: 'Salidas', color: '#f47230' }

export default function Bank({ rows, currentMonth }) {
  const [tab, setTab] = useState('summary')
  const total = bankTotals(rows)
  const months = useMemo(() => bankMonths(rows), [rows])
  const closed = months.filter((m) => m.month !== currentMonth)
  const props = { rows, months, closed, currentMonth }

  return (
    <div className="space-y-6">
      <PageHeader title="Banco" sub={`Movimientos del ${fullDay(rows[0].date)} al ${fullDay(rows.at(-1).date)}, con IVA`} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <Stat label="Entradas" value={euros(total.income)} />
        <Stat label="Salidas" value={euros(total.spent)} />
        <Stat label="Diferencia" value={euros(total.balance)} />
        <Stat label="Movimientos" value={units(rows.length)} />
      </div>
      <Tabs label="Secciones del banco" tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'summary' && <Summary {...props} />}
      {tab === 'categories' && <Categories {...props} />}
      {tab === 'analysis' && <Analysis {...props} />}
      {tab === 'list' && <List {...props} />}
    </div>
  )
}

function Summary({ rows, months, currentMonth }) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <Card title="Entradas y salidas" sub="* Mes en curso, todavía incompleto">
        <Chart
          data={months.map((m) => ({ ...m, label: monthLabel(m.month).slice(0, 3) + (m.month === currentMonth ? '*' : '') }))}
          x="label" series={[INCOME, SPENT]} format={euros} axisFormat={thousands}
          detail={(m) => `Diferencia: ${euros(m.balance)}`}
        />
      </Card>
      <Card title="Saldo acumulado" sub="Partiendo de cero el primer día">
        <Chart
          data={runningBalance(rows).map((d) => ({ ...d, label: shortDay(d.date) }))}
          x="label" series={[{ key: 'balance', name: 'Saldo', color: '#257de0', line: true }]} format={euros} axisFormat={thousands}
        />
      </Card>
    </div>
  )
}

function Categories({ rows, closed }) {
  const categories = spendingByCategory(rows, closed.map((m) => m.month))
  return (
    <div className="space-y-4">
      <Card title="En qué se va el dinero" sub="Todas las salidas del periodo">
        <ul className="grid lg:grid-cols-2 gap-x-10 gap-y-3 text-sm">
          {categories.map((c) => (
            <li key={c.category}>
              <span className="flex justify-between"><span className="font-medium">{CATEGORIES[c.category]}</span><span className="tabular-nums">{euros(c.spent)} <span style={{ color: 'var(--text-muted)' }}>{percent(c.share)}</span></span></span>
              <Meter value={c.spent} max={categories[0].spent} />
            </li>
          ))}
        </ul>
      </Card>
      <DataTable
        label="Gasto mensual por categoría"
        rowKey="category"
        rows={categories}
        columns={[
          { key: 'category', label: 'Categoría', left: true, render: (c) => CATEGORIES[c.category] },
          { key: 'average', label: 'Media al mes', render: (c) => euros(c.average) },
          { key: 'latest', label: monthLabel(closed.at(-1).month), render: (c) => euros(c.latest) },
          { key: 'change', label: 'Sobre la media', fixed: true, render: (c) => <ChangeBadge value={change(c.latest, c.average)} lowerIsBetter /> },
        ]}
      />
    </div>
  )
}

function Analysis({ rows, closed }) {
  const [latest, previous] = [closed.at(-1), closed.at(-2)]
  const top = (sign) => rows.filter((r) => r.amount * sign > 0).toSorted((a, b) => (b.amount - a.amount) * sign).slice(0, 6)
  const comparison = [['income', 'Entradas'], ['spent', 'Salidas'], ['balance', 'Diferencia']]

  return (
    <div className="space-y-4">
      <Card title={`${monthLabel(latest.month)} y ${monthLabel(previous.month)}`} sub="Los dos últimos meses cerrados">
        <div className="grid sm:grid-cols-3 gap-6">
          {comparison.map(([key, label]) => (
            <div key={key} className="text-sm">
              <p style={{ color: 'var(--text-secondary)' }}>{label}</p>
              <p className="text-xl font-bold my-1">{euros(latest[key])}</p>
              <ChangeBadge value={change(latest[key], previous[key])} lowerIsBetter={key === 'spent'} /> <span className="text-xs">antes {euros(previous[key])}</span>
            </div>
          ))}
        </div>
      </Card>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {[['Mayores salidas', -1], ['Mayores entradas', 1]].map(([title, sign]) => (
          <Card key={title} title={title}>
            {top(sign).map((r) => (
              <p key={r.id} className="flex justify-between gap-3 text-sm py-2" style={{ borderTop: '1px solid var(--border-light)' }}>
                <span>{r.description}<span className="block text-xs" style={{ color: 'var(--text-secondary)' }}>{fullDay(r.date)}</span></span>
                <span className="font-semibold tabular-nums">{exactEuros(Math.abs(r.amount))}</span>
              </p>
            ))}
          </Card>
        ))}
      </div>
    </div>
  )
}

function List({ rows, months }) {
  const [filters, setFilters] = useState({ search: '', bank: '', category: '', month: '' })
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }))
  const found = rows.filter((r) =>
    r.description.toLowerCase().includes(filters.search.toLowerCase())
    && (!filters.bank || r.bank === filters.bank)
    && (!filters.category || r.category === filters.category)
    && r.date.startsWith(filters.month))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Search label="Buscar concepto" value={filters.search} onChange={set('search')} />
        <Select label="Mes" value={filters.month} onChange={set('month')} options={[['', 'Todos los meses'], ...months.toReversed().map((m) => [m.month, monthLabel(m.month)])]} />
        <Select label="Banco" value={filters.bank} onChange={set('bank')} options={[['', 'Todos los bancos'], ...[...new Set(rows.map((r) => r.bank))].sort().map((b) => [b, b])]} />
        <Select label="Categoría" value={filters.category} onChange={set('category')} options={[['', 'Todas las categorías'], ...Object.entries(CATEGORIES)]} />
        <p className="text-sm ml-auto">{units(found.length)} movimientos, <strong>{exactEuros(bankTotals(found).balance)}</strong></p>
      </div>
      <DataTable
        label="Movimientos"
        rows={found}
        initialSort={{ key: 'date', direction: -1 }}
        columns={[
          { key: 'date', label: 'Fecha', left: true, render: (r) => fullDay(r.date) },
          { key: 'bank', label: 'Banco', left: true },
          { key: 'description', label: 'Concepto', left: true },
          { key: 'category', label: 'Categoría', left: true, render: (r) => CATEGORIES[r.category] },
          { key: 'amount', label: 'Importe', render: (r) => <span style={{ color: r.amount > 0 ? '#2D5C3C' : undefined }}>{r.amount > 0 ? '+' : ''}{exactEuros(r.amount)}</span> },
        ]}
      />
    </div>
  )
}
