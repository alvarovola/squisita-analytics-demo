import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { euros, units } from '../lib/format'

export default function TopProductsTable({ products, period }) {
  const max = products[0]?.revenue

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div>
          <h2 className="font-bold tracking-tight">Lo que más factura</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{period}</p>
        </div>
        <Link to="/products" className="focus-ring flex items-center gap-1.5 text-sm font-semibold" style={{ color: 'var(--accent-dark)' }}>
          Ver márgenes <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            <th scope="col" className="text-left font-medium pb-2">Producto</th>
            <th scope="col" className="text-right font-medium pb-2">Unidades</th>
            <th scope="col" className="text-right font-medium pb-2">Ingresos</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.name} style={{ borderTop: '1px solid var(--border-light)' }}>
              <th scope="row" className="text-left font-medium py-2.5">
                {p.name}
                <div className="mt-1.5 h-1 rounded-full" style={{ background: 'var(--border-light)' }}>
                  <div className="h-full rounded-full" style={{ width: `${(p.revenue / max) * 100}%`, background: 'var(--accent)' }} />
                </div>
              </th>
              <td className="text-right tabular-nums">{units(p.units)}</td>
              <td className="text-right tabular-nums font-semibold">{euros(p.revenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
