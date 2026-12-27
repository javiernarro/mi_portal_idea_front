import { describe, expect, it } from 'vitest'
import { fechaNotificacion } from '../fechaNotificacion'

const ahora = new Date('2026-12-27T15:00:00').getTime()

describe('fechaNotificacion', () => {
  it('lo reciente se dice en relativo', () => {
    expect(fechaNotificacion('2026-12-27 13:00:00', ahora)).toBe('hace 2 horas')
    expect(fechaNotificacion('2026-12-27 14:55:00', ahora)).toBe('hace 5 minutos')
    expect(fechaNotificacion('2026-12-24 15:00:00', ahora)).toBe('hace 3 días')
    expect(fechaNotificacion('2026-12-26 15:00:00', ahora)).toBe('ayer')
  })
  it('a partir de 7 días muestra la fecha', () => {
    expect(fechaNotificacion('2026-12-20 15:00:00', ahora)).toBe('20-dic-2026')
    expect(fechaNotificacion('2026-09-12 08:30:00', ahora)).toBe('12-sep-2026')
    expect(fechaNotificacion('2025-10-15 10:00:00', ahora)).toBe('15-oct-2025')
  })
  it('una fecha inválida no rompe la lista', () => {
    expect(fechaNotificacion('', ahora)).toBe('')
  })
})
