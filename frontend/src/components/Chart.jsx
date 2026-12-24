import { Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const TICK = { fontSize: 12, fill: '#4A4035' }

function ChartTooltip({ active, payload, label, format, detail }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl p-3.5 text-xs text-white" style={{ background: '#0A0A0A', minWidth: 170 }}>
      <p className="font-semibold mb-2">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 py-0.5">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} aria-hidden="true" />
          <span className="flex-1 text-white/75">{p.name}</span>
          <span className="font-semibold tabular-nums">{format(p.value)}</span>
        </p>
      ))}
      {detail && <p className="mt-1 text-white/75">{detail(payload[0].payload)}</p>}
    </div>
  )
}

/**
 * Barras o líneas con un solo eje. `series` es [{ key, name, color, line? }],
 * `detail` añade una frase al pie de la etiqueta y `target` dibuja una línea de referencia.
 */
export default function Chart({ data, x, series, format, axisFormat = format, detail, target, domain, height = 260 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} barGap={2} accessibilityLayer>
        <CartesianGrid stroke="#EAE5D8" vertical={false} />
        <XAxis dataKey={x} tick={TICK} axisLine={false} tickLine={false} minTickGap={16} interval={data.length <= 7 ? 0 : 'preserveEnd'} />
        <YAxis tickFormatter={axisFormat} tick={TICK} axisLine={false} tickLine={false} width={60} domain={domain} />
        <Tooltip content={<ChartTooltip format={format} detail={detail} />} cursor={{ fill: 'rgba(234,229,216,0.5)' }} />
        {series.length > 1 && <Legend itemSorter={null} iconType="circle" iconSize={8} formatter={(name) => <span className="text-xs text-[#4A4035]">{name}</span>} />}
        {target && <ReferenceLine y={target} stroke="#4A4035" strokeDasharray="4 4" />}
        {series.map(({ key, name, color, line }) => line
          ? <Line key={key} dataKey={key} name={name} stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} />
          : <Bar key={key} dataKey={key} name={name} fill={color} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />)}
      </ComposedChart>
    </ResponsiveContainer>
  )
}
