import { useState } from 'react'
import { DataTable, PageHeader, Search, Select, Tabs } from '../components/ui'
import { mapDescription } from '../lib/edits'
import { euros, exactEuros, fullDay, units } from '../lib/format'

/** Junta las líneas sin reconocer que tienen el mismo proveedor y el mismo nombre. */
function groupUnknown(purchases) {
  const groups = new Map()
  for (const p of purchases) {
    if (p.ingredient !== null) continue
    const id = `${p.supplier}|${p.description}`
    if (!groups.has(id)) groups.set(id, { id, supplier: p.supplier, description: p.description, lines: 0, total: 0, last: p.date })
    const group = groups.get(id)
    group.lines += 1
    group.total += p.total
  }
  return [...groups.values()]
}

export default function Purchases({ data, edit }) {
  const [tab, setTab] = useState('history')
  const unknown = groupUnknown(data.purchases)

  return (
    <div className="space-y-6">
      <PageHeader title="Compras" sub="Líneas de las facturas de proveedor. La más reciente fija el precio de cada ingrediente" />
      <Tabs label="Secciones de compras" tabs={[['history', 'Historial'], ['unknown', 'Sin asignar', unknown.length]]} value={tab} onChange={setTab} />
      {tab === 'history' ? <History purchases={data.purchases} /> : <Unknown groups={unknown} ingredients={data.ingredients} edit={edit} />}
    </div>
  )
}

function History({ purchases }) {
  const [search, setSearch] = useState('')
  const [supplier, setSupplier] = useState('')
  const suppliers = [...new Set(purchases.map((p) => p.supplier))].sort()
  const text = search.toLowerCase()
  const rows = purchases.filter((p) =>
    (!supplier || p.supplier === supplier) && `${p.description} ${p.invoice}`.toLowerCase().includes(text))

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Search label="Buscar producto o factura" value={search} onChange={setSearch} />
        <Select label="Proveedor" value={supplier} onChange={setSupplier} options={[['', 'Todos los proveedores'], ...suppliers.map((s) => [s, s])]} />
        <p className="text-sm ml-auto">{units(rows.length)} líneas, <strong>{euros(rows.reduce((total, p) => total + p.total, 0))}</strong> sin IVA</p>
      </div>
      <DataTable
        label="Historial de compras"
        rows={rows}
        columns={[
          { key: 'date', label: 'Fecha', left: true, render: (p) => fullDay(p.date) },
          { key: 'supplier', label: 'Proveedor', left: true },
          { key: 'invoice', label: 'Factura', left: true },
          { key: 'description', label: 'En la factura', left: true },
          {
            key: 'ingredientName', label: 'Ingrediente', left: true,
            render: (p) => p.ingredientName ?? <span className="badge" style={{ background: 'rgba(217,119,6,0.14)', color: '#7c3a06' }}>Sin asignar</span>,
          },
          { key: 'quantity', label: 'Cantidad', render: (p) => `${units(p.quantity)} ${p.unit}` },
          { key: 'price', label: 'Precio', render: (p) => exactEuros(p.price) },
          { key: 'total', label: 'Total', render: (p) => exactEuros(p.total) },
        ]}
      />
    </>
  )
}

function Unknown({ groups, ingredients, edit }) {
  if (groups.length === 0) return <p className="card p-8 text-center text-sm">Todas las líneas tienen su ingrediente.</p>
  return (
    <>
      <p className="text-sm">Nombres que no se han reconocido. Al elegir un ingrediente se asigna a todas sus líneas.</p>
      <DataTable
        label="Líneas sin asignar"
        rows={groups}
        columns={[
          { key: 'description', label: 'En la factura', left: true },
          { key: 'supplier', label: 'Proveedor', left: true },
          { key: 'lines', label: 'Líneas' },
          { key: 'last', label: 'Última', render: (g) => fullDay(g.last) },
          { key: 'total', label: 'Total', render: (g) => exactEuros(g.total) },
          {
            key: 'assign', label: 'Asignar a', fixed: true,
            render: (g) => (
              <Select
                label={`Ingrediente para ${g.description}`}
                value=""
                onChange={(id) => edit(mapDescription(g.supplier, g.description, id))}
                options={[['', 'Elegir'], ...ingredients.map((i) => [i.id, i.name])]}
              />
            ),
          },
        ]}
      />
    </>
  )
}
