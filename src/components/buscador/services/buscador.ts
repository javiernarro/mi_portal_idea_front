import { api_mi_portal } from '@/api'
import { conPasos, PASOS_EXCEL, progresoDescarga } from '@/helper/pasos'
import type { IOpcionesBuscador, IResultadoBuscador } from '../interfaces/buscador'

const base = '/busqueda-capacitaciones'

export const getOpcionesBuscador = async (): Promise<IOpcionesBuscador> => {
  const { data } = await api_mi_portal.get<IOpcionesBuscador>(`${base}/opciones`)
  return data
}

export const getResultadosBuscador = async (params: Record<string, string>): Promise<IResultadoBuscador> => {
  const { data } = await api_mi_portal.get<IResultadoBuscador>(base, { params })
  return data
}

/** Descarga el Excel con los mismos filtros que la pantalla. */
export const descargarExcelBuscador = async (params: Record<string, string>) => {
  // Pasos (22-dic-2026): solo informan; la descarga es la misma de antes
  const r = await conPasos('Exportando a Excel', PASOS_EXCEL, () =>
    api_mi_portal.get(`${base}/excel`, { params, responseType: 'blob', onDownloadProgress: progresoDescarga }),
  )
  if (!r) return
  const nombre =
    /filename="?([^"]+)"?/.exec(r.headers['content-disposition'] ?? '')?.[1] ??
    'Busqueda de capacitaciones.xlsx'
  const liga = document.createElement('a')
  liga.href = URL.createObjectURL(r.data as Blob)
  liga.download = nombre
  liga.click()
  URL.revokeObjectURL(liga.href)
}
