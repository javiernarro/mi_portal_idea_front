// Fecha de una notificación (Javier, 27-dic-2026): lo de la última semana en relativo ("hace 2 horas"),
// lo más antiguo con su fecha ("12-sep-2026"). La fecha llega en hora local del servidor.
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const SEMANA = 7 * 24 * 60 * 60
const relativo = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })

export const fechaNotificacion = (f: string, ahora: number = Date.now()) => {
  const fecha = new Date(f.replace(' ', 'T'))
  const s = Math.round((fecha.getTime() - ahora) / 1000)
  if (Number.isNaN(s)) return ''
  if (Math.abs(s) >= SEMANA)
    return `${fecha.getDate()}-${MESES[fecha.getMonth()]}-${fecha.getFullYear()}`
  const pasos: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, 'second'],
    [60, 'minute'],
    [24, 'hour'],
  ]
  let v = s
  for (const [n, u] of pasos) {
    if (Math.abs(v) < n) return relativo.format(v, u)
    v = Math.round(v / n)
  }
  return relativo.format(v, 'day')
}
