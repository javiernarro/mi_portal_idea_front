import { describe, expect, it, vi, beforeEach } from 'vitest'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/api', () => ({ api_mi_portal: { get } }))
vi.mock('@tanstack/vue-query', () => ({ useQuery: () => ({ data: { value: undefined }, isLoading: { value: false } }) }))
vi.mock('../services/orden', () => ({ getOrdenes: vi.fn() }))

import useOrdenes from '../composables/useOrdenes'

describe('descargar evidencia o archivo', () => {
  const tipos: string[] = []
  beforeEach(() => {
    tipos.length = 0
    get.mockReset()
    get.mockResolvedValue({ data: new Blob(['<script>x</script>'], { type: 'text/html' }) })
    URL.createObjectURL = vi.fn((b: Blob) => (tipos.push(b.type), 'blob:x'))
    window.open = vi.fn()
  })

  it('codifica el nombre y abre con el tipo de su extensión, nunca como página', async () => {
    const { descargar } = useOrdenes()
    await descargar('a b.pdf')
    expect(get.mock.calls[0]?.[0]).toBe('/orden/file/a%20b.pdf')
    await descargar('x.docx')
    await descargar('x.png')
    await descargar('x.html')
    expect(tipos).toEqual([
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/png',
      'application/octet-stream',
    ])
  })
})
