// REN-3 / lote 2 (rendimiento, 9-dic-2026): pdfmake pesa la mitad del portal (2 MB) y solo se usa para
// DC-3, constancias, Re-Cat y PDF de Alimentos y Hospedaje. Se descarga hasta que se genera un PDF.
import type pdfMakeTipo from 'pdfmake/build/pdfmake'

type PdfMake = typeof pdfMakeTipo
let cargado: Promise<PdfMake> | null = null

export const cargarPdfMake = (): Promise<PdfMake> => {
  cargado ??= (async () => {
    const pdfMake = ((await import('pdfmake/build/pdfmake')) as unknown as { default: PdfMake }).default
    const fuentes = ((await import('pdfmake/build/vfs_fonts')) as unknown as { default: Record<string, string> }).default
    const p = pdfMake as PdfMake & { vfs?: Record<string, string>; addVirtualFileSystem?: (v: Record<string, string>) => void }
    if (!p.vfs || !Object.keys(p.vfs).length) {
      if (p.addVirtualFileSystem) p.addVirtualFileSystem(fuentes)
      else p.vfs = fuentes
    }
    return pdfMake
  })().catch((e) => {
    cargado = null
    throw e
  })
  return cargado
}
