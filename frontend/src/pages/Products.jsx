import { useState } from 'react'
import { DataTable, MarginBadge, PageHeader, Search, Toggle } from '../components/ui'
import { exactEuros } from '../lib/format'

const amount = (n) => (n === null ? 'Sin datos' : exactEuros(n))
const capitalize = (text) => text[0].toUpperCase() + text.slice(1)

export default function Products({ products }) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const categories = [...new Set(products.map((p) => p.category))]
  const rows = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) && (category === 'all' || p.category === category))

  return (
    <div className="space-y-6">
      <PageHeader title="Margen por producto" sub="Precio de carta sin IVA menos el coste de sus ingredientes a precio de hoy" />
      <div className="flex flex-wrap gap-3">
        <Search label="Buscar producto" value={search} onChange={setSearch} />
        <Toggle label="Categoría" options={[['all', 'Todos'], ...categories.map((c) => [c, capitalize(c)])]} value={category} onChange={setCategory} />
      </div>
      <DataTable
        label="Margen por producto"
        rows={rows}
        initialSort={{ key: 'marginPct', direction: 1 }}
        columns={[
          { key: 'name', label: 'Producto', left: true },
          { key: 'category', label: 'Categoría', left: true, render: (p) => capitalize(p.category) },
          { key: 'price', label: 'Precio sin IVA', render: (p) => amount(p.price) },
          { key: 'cost', label: 'Coste', render: (p) => amount(p.cost) },
          { key: 'margin', label: 'Margen', render: (p) => amount(p.margin) },
          { key: 'marginPct', label: 'Margen %', render: (p) => <MarginBadge pct={p.marginPct} /> },
        ]}
      />
    </div>
  )
}
