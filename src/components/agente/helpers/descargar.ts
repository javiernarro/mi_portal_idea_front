import { mensajeError } from '@/helper/mensajes'
import { descargarPdf } from '../services/agente'

/** Descarga un PDF protegido (con la sesión) y lo guarda con el nombre indicado. */
export const guardarPdf = async (ruta: string, nombre: string) => {
  try {
    const blob = await descargarPdf(ruta)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${nombre.replace(/[\\/:*?"<>|]+/g, ' ').trim()}.pdf`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  } catch {
    mensajeError('No se pudo descargar el documento.')
  }
}
