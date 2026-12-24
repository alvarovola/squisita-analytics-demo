import { useEffect, useMemo, useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { loadData, shape } from './lib/data'
import Bank from './pages/Bank'
import Dashboard from './pages/Dashboard'
import FixedCosts from './pages/FixedCosts'
import Ingredients from './pages/Ingredients'
import Products from './pages/Products'
import Purchases from './pages/Purchases'
import Sales from './pages/Sales'
import Settings from './pages/Settings'

export default function App() {
  // `raw` son los datos tal como llegan, más lo que se edite en el panel
  const [raw, setRaw] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    loadData().then(setRaw).catch(() => setError(true))
  }, [])

  const data = useMemo(() => raw && shape(raw), [raw])

  if (error) {
    return (
      <p role="alert" className="p-8">
        No se han podido cargar los datos. En local, ejecuta antes <code>python -m scripts.run_demo</code>.
      </p>
    )
  }
  if (!data) return null

  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard data={data} />} />
          <Route path="sales" element={<Sales tickets={data.tickets} />} />
          <Route path="products" element={<Products products={data.products} />} />
          <Route path="purchases" element={<Purchases data={data} edit={setRaw} />} />
          <Route path="ingredients" element={<Ingredients data={data} edit={setRaw} />} />
          <Route path="fixed-costs" element={<FixedCosts data={data} edit={setRaw} />} />
          <Route path="bank" element={<Bank rows={data.bank} currentMonth={raw.currentMonth} />} />
          <Route path="settings" element={<Settings data={data} edit={setRaw} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
