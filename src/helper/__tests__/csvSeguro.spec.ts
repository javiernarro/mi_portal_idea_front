import { describe, expect, it } from 'vitest'
import { exportarSeguro, valorCsvSeguro } from '../csvSeguro'

describe('CSV seguro (P-8/M-038)', () => {
  it('antepone apóstrofo a lo que Excel tomaría como fórmula', () => {
    for (const v of ['=HYPERLINK("x")', '+1', '-2', '@SUM(A1)', '\t=1', '\r=1'])
      expect(valorCsvSeguro(v)).toBe(`'${v}`)
  })
  it('deja igual los textos normales y los que no son texto', () => {
    expect(valorCsvSeguro('JUAN PÉREZ')).toBe('JUAN PÉREZ')
    expect(valorCsvSeguro(5)).toBe(5)
    expect(valorCsvSeguro(null)).toBe(null)
    expect(exportarSeguro({ data: { email: '=1+1' }, field: 'email' })).toBe("'=1+1")
  })
})
