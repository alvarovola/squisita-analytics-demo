const format = (options) => {
  const formatter = new Intl.NumberFormat('es-ES', { useGrouping: 'always', ...options })
  return (n) => formatter.format(n)
}

export const euros = format({ style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
export const exactEuros = format({ style: 'currency', currency: 'EUR' })
export const thousands = (n) => `${format({ maximumFractionDigits: 1 })(n / 1000)}\u00a0k€`
export const units = format({})
export const oneDecimal = format({ minimumFractionDigits: 1, maximumFractionDigits: 1 })
export const signed = format({ minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero' })
export const percent = (n) => `${oneDecimal(n)} %`

const day = (options) => {
  const formatter = new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', ...options })
  return (isoDate) => formatter.format(new Date(isoDate))
}
export const shortDay = day({ day: 'numeric', month: 'short' })
export const fullDay = day({ day: 'numeric', month: 'short', year: 'numeric' })
export const longDay = day({ weekday: 'long', day: 'numeric', month: 'long' })
