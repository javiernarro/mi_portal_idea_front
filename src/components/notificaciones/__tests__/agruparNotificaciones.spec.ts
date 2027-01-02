import { describe, expect, it } from 'vitest'
import { agruparNotificaciones } from '../agruparNotificaciones'
import type { INotificacion } from '../servicios'

const n = (id: number, tipo: string, fija = false): INotificacion => ({
  id,
  tipo,
  titulo: tipo,
  mensaje: '',
  enlace: null,
  leidaEn: null,
  createdAt: '2027-01-02 01:00:00',
  fija,
})

describe('agruparNotificaciones', () => {
  it('la agenda por cotización va en su propia sección, arriba de todo', () => {
    const b = agruparNotificaciones([n(1, 'cursos.nueva'), n(2, 'cursos.nueva'), n(3, 'cotizacion.tentativa'), n(4, 'cotizacion.firme')])
    expect(b.map((x) => x.clave)).toEqual(['cotizacion', 'cursos'])
    expect(b[0]!.titulo).toBe('Agenda por cotización')
    expect(b[0]!.items.map((x) => x.id)).toEqual([3, 4])
  })
  it('también queda arriba de un bloque con avisos fijos', () => {
    const b = agruparNotificaciones([n(1, 'cursos.lugares', true), n(2, 'cotizacion.liberada'), n(3, 'algo.raro')])
    expect(b.map((x) => x.clave)).toEqual(['cotizacion', 'cursos', 'otras'])
  })
})

describe('tonoNotificacion', () => {
  it('distingue lo tentativo, lo confirmado y lo liberado', async () => {
    const { tonoNotificacion } = await import('../agruparNotificaciones')
    expect(tonoNotificacion(n(1, 'cotizacion.tentativa'), false)).toBe('accion')
    expect(tonoNotificacion(n(2, 'cotizacion.firme'), false)).toBe('exito')
    expect(tonoNotificacion(n(3, 'cotizacion.liberada'), false)).toBe('alerta')
    expect(tonoNotificacion(n(4, 'seguridad.bloqueo'), false)).toBe('alerta')
    expect(tonoNotificacion(n(5, 'cursos.lugares', true), true)).toBe('accion')
    expect(tonoNotificacion(n(6, 'cursos.lugares'), false)).toBe('info')
  })
})
