import { Card, NumberField, PageHeader } from '../components/ui'
import { setDough } from '../lib/edits'
import { exactEuros } from '../lib/format'

const precise = (n) => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 3 })

export default function Settings({ data, edit }) {
  const pizzas = data.products.filter((p) => p.lines.some((line) => line.ingredient === null))

  return (
    <div className="space-y-6">
      <PageHeader title="Configuración" sub="La receta de la masa, que comparten todas las pizzas" />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
        <Card title="Masa" sub="Cantidades para una bola">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ color: 'var(--text-secondary)' }}>
                <th scope="col" className="text-left font-medium pb-2">Ingrediente</th>
                <th scope="col" className="text-right font-medium pb-2">Cantidad</th>
                <th scope="col" className="text-right font-medium pb-2">Coste</th>
              </tr>
            </thead>
            <tbody>
              {data.dough.map((line) => (
                <tr key={line.id} style={{ borderTop: '1px solid var(--border-light)' }}>
                  <th scope="row" className="text-left font-medium py-2">{line.name}</th>
                  <td className="text-right"><NumberField label={`Gramos de ${line.name}`} value={line.quantity} onSave={(grams) => edit(setDough(line.id, grams))} suffix="g" /></td>
                  <td className="text-right tabular-nums">{precise(line.cost)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-bold" style={{ borderTop: '2px solid var(--border)' }}>
                <th scope="row" colSpan={2} className="text-left pt-3">Coste de una bola</th>
                <td className="text-right tabular-nums pt-3">{precise(data.doughCost)}</td>
              </tr>
            </tfoot>
          </table>
        </Card>
        <Card title="Lo que lleva masa" sub="Al cambiar una cantidad se actualiza el coste de todos">
          {pizzas.map((p) => (
            <p key={p.id} className="flex justify-between text-sm py-2" style={{ borderTop: '1px solid var(--border-light)' }}>
              <span>{p.name}</span><span className="tabular-nums">{exactEuros(p.cost)}</span>
            </p>
          ))}
        </Card>
      </div>
    </div>
  )
}
