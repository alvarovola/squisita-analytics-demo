import { ChevronDown, ChevronRight } from 'lucide-react'
import { Fragment, useState } from 'react'
import { DataTable, MarginBadge, NumberField, PageHeader, Search, Tabs } from '../components/ui'
import { setPrice } from '../lib/edits'
import { exactEuros, fullDay } from '../lib/format'

const TABS = [['raw', 'Materias primas'], ['resold', 'Revendidos'], ['made', 'Fabricados']]
const amount = (n) => (n === null ? 'Sin datos' : exactEuros(n))

export default function Ingredients({ data, edit }) {
  const [tab, setTab] = useState('raw')
  const [search, setSearch] = useState('')
  const matches = (item) => item.name.toLowerCase().includes(search.toLowerCase())

  const prices = new Map(data.ingredients.map((i) => [i.id, i.price]))
  const resold = data.products.filter((p) => p.isResold)
  const resoldIngredients = new Set(resold.map((p) => p.lines[0].ingredient))

  const priceField = (id, name) => (
    <NumberField label={`Precio de ${name}`} value={prices.get(id)} onSave={(price) => edit(setPrice(id, price))} suffix="€" />
  )

  return (
    <div className="space-y-6">
      <PageHeader title="Ingredientes" sub="Al cambiar un precio se recalcula el coste de todo lo que lo lleva" />
      <Tabs label="Tipos de ingrediente" tabs={TABS} value={tab} onChange={setTab} />
      <Search label="Buscar" value={search} onChange={setSearch} />

      {tab === 'raw' && (
        <DataTable
          label="Materias primas"
          rows={data.ingredients.filter((i) => !resoldIngredients.has(i.id) && matches(i))}
          columns={[
            { key: 'name', label: 'Ingrediente', left: true },
            { key: 'supplier', label: 'Proveedor', left: true },
            { key: 'unit', label: 'Unidad', left: true },
            { key: 'price', label: 'Precio sin IVA', render: (i) => priceField(i.id, i.name) },
            { key: 'date', label: 'Última factura', render: (i) => (i.date ? fullDay(i.date) : 'Editado a mano') },
          ]}
        />
      )}
      {tab === 'resold' && (
        <DataTable
          label="Productos revendidos"
          rows={resold.filter(matches)}
          initialSort={{ key: 'marginPct', direction: 1 }}
          columns={[
            { key: 'name', label: 'Producto', left: true },
            { key: 'price', label: 'Venta sin IVA', render: (p) => exactEuros(p.price) },
            { key: 'cost', label: 'Compra', render: (p) => priceField(p.lines[0].ingredient, p.name) },
            { key: 'margin', label: 'Margen', render: (p) => amount(p.margin) },
            { key: 'marginPct', label: 'Margen %', render: (p) => <MarginBadge pct={p.marginPct} /> },
          ]}
        />
      )}
      {tab === 'made' && <Made products={data.products.filter((p) => !p.isResold && matches(p))} priceField={priceField} />}
    </div>
  )
}

function Made({ products, priceField }) {
  const [open, setOpen] = useState(products[0]?.id)
  return (
    <div className="card relative overflow-x-auto" tabIndex={0} role="region" aria-label="Productos fabricados">
      <table className="w-full text-sm whitespace-nowrap">
        <thead>
          <tr style={{ color: 'var(--text-secondary)' }}>
            {['Producto', 'Venta sin IVA', 'Coste', 'Margen', 'Margen %'].map((text, i) => (
              <th key={text} scope="col" className={`font-medium px-4 py-3 ${i ? 'text-right' : 'text-left'}`}>{text}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const isOpen = open === p.id
            const Icon = isOpen ? ChevronDown : ChevronRight
            return (
              <Fragment key={p.id}>
                <tr style={{ borderTop: '1px solid var(--border-light)' }}>
                  <th scope="row" className="text-left font-medium px-4 py-2.5">
                    <button className="focus-ring flex items-center gap-2" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : p.id)}>
                      <Icon size={14} aria-hidden="true" /> {p.name}
                    </button>
                  </th>
                  <td className="text-right px-4 tabular-nums">{exactEuros(p.price)}</td>
                  <td className="text-right px-4 tabular-nums">{amount(p.cost)}</td>
                  <td className="text-right px-4 tabular-nums">{amount(p.margin)}</td>
                  <td className="text-right px-4"><MarginBadge pct={p.marginPct} /></td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={5} className="px-4 pb-4 pt-1" style={{ background: 'var(--bg-app)' }}>
                      <table className="w-full text-xs">
                        <thead>
                          <tr style={{ color: 'var(--text-secondary)' }}>
                            {['Ingrediente', 'Cantidad', 'Precio de compra', 'Coste'].map((text, i) => (
                              <th key={text} scope="col" className={`font-medium py-2 ${i ? 'text-right' : 'text-left pl-6'}`}>{text}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {p.lines.map((line) => (
                            <tr key={line.name} style={{ borderTop: '1px solid var(--border)' }}>
                              <th scope="row" className="text-left font-normal py-1.5 pl-6">{line.name}</th>
                              <td className="text-right tabular-nums">{line.quantity} {line.unit}</td>
                              <td className="text-right">{line.ingredient === null ? 'Receta aparte' : priceField(line.ingredient, line.name)}</td>
                              <td className="text-right tabular-nums">{amount(line.cost)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
