import { describe, expect, it } from 'vitest'
import { temporadaDe, temporadaForzada } from '../efectos/temporadas'

const d = (m: number, dia: number) => new Date(2027, m - 1, dia, 12)

describe('temporadas de Inicio', () => {
  it('cada fecha da su temporada', () => {
    expect(temporadaDe(d(12, 1))).toBe('navidad')
    expect(temporadaDe(d(12, 31))).toBe('navidad')
    expect(temporadaDe(d(1, 1))).toBe('anonuevo')
    expect(temporadaDe(d(1, 6))).toBe('anonuevo')
    expect(temporadaDe(d(2, 24))).toBe('bandera')
    expect(temporadaDe(d(4, 28))).toBe('seguridad')
    expect(temporadaDe(d(5, 10))).toBe('madres')
    expect(temporadaDe(d(5, 15))).toBe('maestro')
    expect(temporadaDe(d(9, 13))).toBe('patrias')
    expect(temporadaDe(d(9, 16))).toBe('patrias')
    expect(temporadaDe(d(10, 30))).toBe('halloween')
    expect(temporadaDe(d(10, 31))).toBe('halloween')
    expect(temporadaDe(d(11, 1))).toBe('muertos')
    expect(temporadaDe(d(11, 2))).toBe('muertos')
  })
  it('fuera de fechas no hay efecto', () => {
    for (const [m, dia] of [
      [1, 7],
      [2, 23],
      [2, 25],
      [4, 27],
      [5, 11],
      [5, 16],
      [9, 12],
      [9, 17],
      [10, 29],
      [11, 3],
      [11, 30],
      [7, 15],
    ] as const)
      expect(temporadaDe(d(m, dia))).toBeNull()
  })
  it('?temporada= solo acepta temporadas conocidas', () => {
    expect(temporadaForzada('?temporada=halloween')).toBe('halloween')
    expect(temporadaForzada('?temporada=<script>')).toBeNull()
    expect(temporadaForzada('')).toBeNull()
  })
})
