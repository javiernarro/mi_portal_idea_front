import { describe, expect, it, vi, beforeEach } from 'vitest'

const { fire } = vi.hoisted(() => ({ fire: vi.fn(() => Promise.resolve({ isConfirmed: false })) }))
vi.mock('../swal', () => ({ default: { fire } }))

import { mensajeOk, mensajeOkClick, pregunta, observaciones, pedirPassword } from '../mensajes'

describe('mensajes: los títulos se muestran como texto', () => {
  beforeEach(() => fire.mockClear())

  it('ningún ayudante pasa su título como HTML', async () => {
    const t = '<img src=x onerror=alert(1)>'
    mensajeOk(t)
    mensajeOkClick(t)
    pregunta(t, 'x')
    observaciones(t)
    await pedirPassword(t, 'x')
    expect(fire).toHaveBeenCalledTimes(5)
    for (const [opciones] of fire.mock.calls as unknown as [Record<string, unknown>][]) {
      expect(opciones.title).toBeUndefined()
      expect(opciones.titleText).toBe(t)
    }
  })
})
