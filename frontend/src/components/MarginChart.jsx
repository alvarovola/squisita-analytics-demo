import { useState } from 'react'
import { euros, thousands } from '../lib/format'
import Chart from './Chart'
import { Card, Toggle } from './ui'

const REVENUE = { key: 'revenue', name: 'Ingresos', color: '#257de0' }
const MONTHLY = [
  REVENUE,
  { key: 'cogs', name: 'Coste de producto', color: '#f47230' },
  { key: 'margin', name: 'Margen bruto', color: '#008a17', line: true },
]

export default function MarginChart({ months, weeks }) {
  const [view, setView] = useState('months')
  const monthly = view === 'months'

  return (
    <Card
      title="Evolución"
      sub={monthly ? '* Mes en curso, todavía incompleto' : 'Ingresos de las últimas 8 semanas completas'}
      actions={<Toggle label="Agrupar por" options={[['months', 'Mensual'], ['weeks', 'Semanal']]} value={view} onChange={setView} />}
    >
      <Chart data={monthly ? months : weeks} x="period" series={monthly ? MONTHLY : [REVENUE]} format={euros} axisFormat={thousands} height={280} />
    </Card>
  )
}
