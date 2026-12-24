import { AlertCircle, CheckCircle2 } from 'lucide-react'

const STATUS = {
  ok:    { icon: CheckCircle2, color: '#2D5C3C', background: 'rgba(74,124,89,0.08)', label: 'Al día' },
  error: { icon: AlertCircle, color: '#990000', background: 'rgba(204,0,0,0.06)', label: 'Error' },
}

export default function SyncStatus({ sync }) {
  const { icon: Icon, color, background, label } = STATUS[sync.status]
  const when = new Date(sync.synced_at).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

  return (
    <div className="card p-5">
      <h2 className="font-bold tracking-tight">Sincronización</h2>
      <div className="rounded-xl p-4 mt-4 text-sm" style={{ background }}>
        <p className="flex items-center gap-2 font-semibold" style={{ color }}>
          <Icon size={15} aria-hidden="true" />
          {label}
        </p>
        <p className="mt-1">Ventas del TPV: {sync.message}</p>
        <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{when}</p>
      </div>
    </div>
  )
}
