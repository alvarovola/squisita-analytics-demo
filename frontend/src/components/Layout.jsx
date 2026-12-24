import { Carrot, Landmark, LayoutDashboard, Receipt, Settings, ShoppingBag, TrendingUp, Truck } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/sales', label: 'Ventas', icon: TrendingUp },
  { to: '/products', label: 'Productos', icon: ShoppingBag },
  { to: '/purchases', label: 'Compras', icon: Truck },
  { to: '/ingredients', label: 'Ingredientes', icon: Carrot },
  { to: '/fixed-costs', label: 'Gastos fijos', icon: Receipt },
  { to: '/bank', label: 'Banco', icon: Landmark },
  { to: '/settings', label: 'Configuración', icon: Settings },
]

export default function Layout() {
  return (
    <div className="min-h-screen md:flex">
      <aside
        className="flex items-center justify-between gap-4 px-4 py-3 md:w-60 md:h-screen md:sticky md:top-0 md:flex-col md:items-stretch md:justify-start md:px-3 md:py-4 flex-shrink-0"
        style={{ background: '#0A0A0A' }}
      >
        <div className="flex items-center flex-shrink-0 gap-3 md:px-1 md:pb-3">
          <img
            src="./squisita-logo.png"
            alt=""
            className="w-10 h-10 rounded-full object-cover bg-white"
            style={{ boxShadow: '0 0 0 2px rgba(204,0,0,0.5)' }}
          />
          <p className="leading-none text-white">
            <span className="font-dancing text-lg block">Squisita</span>
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.6)' }}>Analytics</span>
          </p>
        </div>
        <nav className="flex min-w-0 overflow-x-auto md:flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `focus-ring flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm whitespace-nowrap font-medium transition-colors ${
                  isActive ? 'text-white bg-white/15' : 'text-white/60 hover:text-white hover:bg-white/5'
                }`
              }
            >
              <Icon size={15} aria-hidden="true" className="hidden md:block" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex-1 min-w-0">
        <p className="px-4 md:px-8 py-2.5 text-sm" style={{ background: 'var(--border-light)', color: 'var(--text-secondary)' }}>
          Demo: todos los datos son inventados. Lo que edites se pierde al recargar.
        </p>
        <main className="p-4 md:p-8 max-w-7xl">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
