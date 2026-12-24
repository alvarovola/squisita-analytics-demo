import { Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import Chart from '../components/Chart'
import SalesCalendar from '../components/SalesCalendar'
import { Card, ChangeBadge, DataTable, Meter, PageHeader, Search, Stat, Tabs, Toggle } from '../components/ui'
import { euros, exactEuros, fullDay, longDay, oneDecimal, percent, shortDay, thousands, units } from '../lib/format'
import {
  between, byCategory, byDay, byProduct, byWeek, byWeekday, change, medianTicket, pairs, pareto,
  quadrants, resolvePeriod, ticketSizes, totals, trends, unusualDays,
} from '../lib/sales'

const TABS = [
  ['summary', 'Resumen'], ['products', 'Productos'], ['categories', 'Categorías'], ['time', 'Tiempo'], ['trends', 'Tendencias'],
]
const PERIODS = [['7', '7 días'], ['30', '30 días'], ['90', '90 días'], ['month', 'Último mes cerrado']]
const BLUE = '#257de0'
const muted = { color: 'var(--text-secondary)' }

export default function Sales({ tickets }) {
  const [tab, setTab] = useState('summary')
  const [period, setPeriod] = useState('30')

  const range = useMemo(() => resolvePeriod(period, tickets.at(-1).date), [period, tickets])
  const current = useMemo(() => between(tickets, range.from, range.to), [tickets, range])
  const previous = useMemo(() => between(tickets, range.previousFrom, range.previousTo), [tickets, range])
  const Tab = { summary: Summary, products: Products, categories: Categories, time: Time, trends: Trends }[tab]

  return (
    <div className="space-y-6">
      <PageHeader title="Ventas" sub={`Del ${fullDay(range.from)} al ${fullDay(range.to)}, sin IVA`}>
        <Toggle label="Periodo" options={PERIODS} value={period} onChange={setPeriod} />
      </PageHeader>
      <Tabs label="Secciones de ventas" tabs={TABS} value={tab} onChange={setTab} />
      <Tab tickets={tickets} current={current} previous={previous} range={range} key={period} />
    </div>
  )
}

function Summary({ current, previous, range }) {
  const now = totals(current)
  const before = totals(previous)
  const weeks = byWeek(current, range.from, range.to)
  const [group, setGroup] = useState(weeks.length > 5 ? 'week' : 'day')
  const products = byProduct(current)
  const categories = byCategory(current)
  const weekdays = byWeekday(current)
  const bestDay = byDay(current).reduce((best, d) => (d.revenue > best.revenue ? d : best))
  const bestWeekday = weekdays.reduce((best, d) => (d.revenue > best.revenue ? d : best))
  const needed = pareto(products).findIndex((p) => p.accumulated >= 80) + 1

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <Stat label="Ingresos" value={euros(now.revenue)}><ChangeBadge value={change(now.revenue, before.revenue)} /></Stat>
        <Stat label="Tickets" value={units(now.tickets)}><ChangeBadge value={change(now.tickets, before.tickets)} /></Stat>
        <Stat label="Ticket medio" value={exactEuros(now.average)}><ChangeBadge value={change(now.average, before.average)} /></Stat>
        <Stat label="Unidades vendidas" value={units(now.units)}><ChangeBadge value={change(now.units, before.units)} /></Stat>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card
          className="xl:col-span-2"
          title="Evolución de ingresos"
          sub={group === 'week' ? 'Semanas completas, por su lunes' : 'Por día. El local cierra los lunes'}
          actions={weeks.length > 1 && <Toggle label="Agrupar por" options={[['day', 'Diario'], ['week', 'Semanal']]} value={group} onChange={setGroup} />}
        >
          <Chart
            data={(group === 'week' ? weeks : byDay(current)).map((d) => ({ ...d, label: shortDay(d.id) }))}
            x="label"
            series={[{ key: 'revenue', name: 'Ingresos', color: BLUE }]}
            format={euros}
            axisFormat={thousands}
            detail={(d) => `${units(d.tickets)} tickets`}
          />
        </Card>
        <Card title="Por día de la semana" sub="Media de cada día abierto">
          <Chart data={weekdays} x="label" series={[{ key: 'revenue', name: 'Media', color: BLUE }]} format={euros} axisFormat={thousands} />
        </Card>
      </div>

      <Card title="En resumen" sub="Frases que se calculan solas con los datos del periodo">
        <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-2 text-sm list-disc pl-4">
          <li>Lo que más factura es <strong>{products[0].name}</strong>, con {euros(products[0].revenue)}.</li>
          <li>El mejor día fue el <strong>{longDay(bestDay.id)}</strong>, con {euros(bestDay.revenue)}.</li>
          <li>El día más fuerte de la semana es <strong>{bestWeekday.label}</strong>, con {euros(bestWeekday.revenue)} de media.</li>
          <li><strong>{needed} de {products.length} productos</strong> hacen el 80 % de los ingresos.</li>
          <li>La categoría <strong>{categories[0].name}</strong> supone el {percent(categories[0].share)} de los ingresos.</li>
          <li>Cada ticket lleva <strong>{oneDecimal(now.units / now.tickets)} productos</strong> de media.</li>
        </ul>
      </Card>
    </div>
  )
}

const QUADRANTS = {
  estrella: ['Estrella', 'Se vende mucho y factura mucho'],
  premium: ['Premium', 'Se vende poco, pero factura mucho'],
  gancho: ['Gancho', 'Se vende mucho, pero factura poco'],
  debil: ['Débil', 'Se vende poco y factura poco'],
}

function downloadCsv(rows) {
  const number = (n, decimals = 2) => n.toFixed(decimals).replace('.', ',')
  const lines = [
    ['Producto', 'Categoría', 'Unidades', 'Ingresos', '% del total', 'Variación %'],
    ...rows.map((p) => [p.name, p.category, p.units, number(p.revenue), number(p.share, 1), p.change === null ? '' : number(p.change, 1)]),
  ]
  // El BOM hace que Excel lea bien los acentos.
  const url = URL.createObjectURL(new Blob([`\ufeff${lines.map((l) => l.join(';')).join('\n')}`], { type: 'text/csv' }))
  Object.assign(document.createElement('a'), { href: url, download: 'ventas-por-producto.csv' }).click()
  URL.revokeObjectURL(url)
}

function Products({ current, previous }) {
  const [by, setBy] = useState('revenue')
  const [search, setSearch] = useState('')
  const rows = trends(current, previous)
  const ranking = rows.toSorted((a, b) => b[by] - a[by]).slice(0, 10)
  const curve = pareto(rows).map((p, i) => ({ ...p, position: i + 1 }))
  const found = rows.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card title="Ranking" sub="Los 10 primeros" actions={<Toggle label="Ordenar por" options={[['revenue', 'Ingresos'], ['units', 'Unidades']]} value={by} onChange={setBy} />}>
          <ol className="space-y-2.5 text-sm">
            {ranking.map((p) => (
              <li key={p.name}>
                <span className="flex justify-between"><span>{p.name}</span><span className="font-semibold tabular-nums">{by === 'units' ? units(p.units) : euros(p.revenue)}</span></span>
                <Meter value={p[by]} max={ranking[0][by]} />
              </li>
            ))}
          </ol>
        </Card>
        <Card title="Pareto 80/20" sub={`${curve.findIndex((p) => p.accumulated >= 80) + 1} de ${curve.length} productos hacen el 80 % de los ingresos`}>
          <Chart
            data={curve}
            x="position"
            series={[{ key: 'accumulated', name: 'Ingresos acumulados', color: BLUE }]}
            format={percent}
            axisFormat={(n) => `${n} %`}
            domain={[0, 100]}
            target={80}
            detail={(p) => `Al sumar ${p.name}`}
            height={340}
          />
        </Card>
      </div>

      <Card title="Volumen y facturación" sub="Cada producto comparado con la mediana de la carta">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-6">
          {Object.entries(quadrants(rows)).map(([key, list]) => (
            <div key={key}>
              <h3 className="text-sm font-bold">{QUADRANTS[key][0]}</h3>
              <p className="text-xs mb-2" style={muted}>{QUADRANTS[key][1]}</p>
              {list.length === 0 && <p className="text-sm" style={muted}>Ninguno</p>}
              {list.map((p) => (
                <p key={p.name} className="flex justify-between text-sm py-1"><span>{p.name}</span><span className="tabular-nums">{euros(p.revenue)}</span></p>
              ))}
            </div>
          ))}
        </div>
      </Card>

      <div className="flex flex-wrap justify-between gap-3">
        <Search label="Buscar producto" value={search} onChange={setSearch} />
        <button onClick={() => downloadCsv(found)} className="field focus-ring flex items-center gap-2 font-semibold"><Download size={14} aria-hidden="true" /> Descargar CSV</button>
      </div>
      <DataTable
        label="Ventas por producto"
        rowKey="name"
        rows={found}
        initialSort={{ key: 'revenue', direction: -1 }}
        columns={[
          { key: 'name', label: 'Producto', left: true },
          { key: 'category', label: 'Categoría', left: true, render: (p) => <span className="capitalize">{p.category}</span> },
          { key: 'units', label: 'Unidades', render: (p) => units(p.units) },
          { key: 'revenue', label: 'Ingresos', render: (p) => euros(p.revenue) },
          { key: 'share', label: '% del total', render: (p) => percent(p.share) },
          { key: 'change', label: 'Periodo anterior', render: (p) => <ChangeBadge value={p.change} /> },
        ]}
      />
    </div>
  )
}

function Categories({ current }) {
  const rows = byCategory(current)
  return (
    <div className="space-y-4">
      <Card title="Ingresos por categoría" sub="Qué tipo de producto sostiene las ventas">
        <ul className="space-y-4 text-sm">
          {rows.map((c) => (
            <li key={c.name}>
              <span className="flex justify-between"><span className="capitalize font-medium">{c.name}</span><span className="tabular-nums">{euros(c.revenue)} · {percent(c.share)}</span></span>
              <Meter value={c.revenue} max={rows[0].revenue} />
            </li>
          ))}
        </ul>
      </Card>
      <DataTable
        label="Detalle por categoría"
        rowKey="name"
        rows={rows}
        columns={[
          { key: 'name', label: 'Categoría', left: true, render: (c) => <span className="capitalize">{c.name}</span> },
          { key: 'units', label: 'Unidades', render: (c) => units(c.units) },
          { key: 'tickets', label: 'Tickets en los que sale', render: (c) => `${units(c.tickets)} (${percent((c.tickets / current.length) * 100)})` },
          { key: 'revenue', label: 'Ingresos', render: (c) => euros(c.revenue) },
        ]}
      />
    </div>
  )
}

function Time({ tickets, current }) {
  return (
    <div className="space-y-4">
      <SalesCalendar tickets={tickets} />
      <Card title="Tamaño del ticket" sub="Cuántos tickets hay de cada importe en el periodo elegido">
        <p className="text-sm mb-3">Media: <strong>{exactEuros(totals(current).average)}</strong>. Mediana: <strong>{exactEuros(medianTicket(current))}</strong>.</p>
        <Chart data={ticketSizes(current)} x="label" series={[{ key: 'tickets', name: 'Tickets', color: BLUE }]} format={units} height={220} />
      </Card>
    </div>
  )
}

function TrendList({ title, sub, rows }) {
  return (
    <Card title={title} sub={sub}>
      {rows.length === 0 && <p className="text-sm" style={muted}>Ninguno</p>}
      {rows.map((p) => (
        <p key={p.name} className="flex items-center justify-between gap-3 text-sm py-2" style={{ borderTop: '1px solid var(--border-light)' }}>
          <span><span className="font-medium">{p.name}</span><span className="block text-xs" style={muted}>De {euros(p.previousRevenue)} a {euros(p.revenue)}</span></span>
          <ChangeBadge value={p.change} />
        </p>
      ))}
    </Card>
  )
}

function Trends({ tickets, current, previous, range }) {
  const rows = trends(current, previous).filter((p) => p.change !== null).sort((a, b) => b.change - a.change)
  const unusual = unusualDays(tickets, range.from, range.to).slice(0, 6)
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TrendList title="Suben" sub="Más de un 5 % sobre el periodo anterior" rows={rows.filter((p) => p.change > 5).slice(0, 6)} />
        <TrendList title="Bajan" sub="Más de un 5 % sobre el periodo anterior" rows={rows.filter((p) => p.change < -5).reverse().slice(0, 6)} />
        <Card title="Días fuera de lo normal" sub="Se apartan más de un 25 % de lo habitual en ese día de la semana">
          {unusual.length === 0 && <p className="text-sm" style={muted}>Ninguno</p>}
          {unusual.map((d) => (
            <p key={d.id} className="flex items-center justify-between gap-3 text-sm py-2" style={{ borderTop: '1px solid var(--border-light)' }}>
              <span><span className="font-medium inline-block first-letter:uppercase">{longDay(d.id)}</span><span className="block text-xs" style={muted}>{euros(d.revenue)}, cuando lo normal son {euros(d.usual)}</span></span>
              <ChangeBadge value={d.change} />
            </p>
          ))}
        </Card>
        <Card title="Se piden juntos" sub="Parejas que más se repiten en el mismo ticket">
          {pairs(current).slice(0, 6).map((p) => (
            <p key={p.name} className="flex justify-between gap-3 text-sm py-2.5" style={{ borderTop: '1px solid var(--border-light)' }}>
              <span className="font-medium">{p.name}</span><span className="tabular-nums whitespace-nowrap">{units(p.count)} tickets</span>
            </p>
          ))}
        </Card>
      </div>
    </div>
  )
}
