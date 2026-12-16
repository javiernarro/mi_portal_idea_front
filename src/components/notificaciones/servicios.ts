import { api_mi_portal } from '@/api'

export interface INotificacion {
  id: number
  tipo: string
  titulo: string
  mensaje: string
  enlace: string | null
  leidaEn: string | null
  createdAt: string
  /** Aviso fijo: se mantiene hasta que se resuelva la situación */
  fija?: boolean
}

export const getNotificaciones = async (): Promise<INotificacion[]> => {
  const { data } = await api_mi_portal.get<INotificacion[]>('/notificaciones')
  return data
}

export const getPendientes = async (): Promise<boolean> => {
  const { data } = await api_mi_portal.get<{ pendientes: boolean }>('/notificaciones/pendientes')
  return !!data?.pendientes
}

export const marcarLeidas = async () => {
  await api_mi_portal.patch('/notificaciones/leer')
}

/** Evento que se lanza al abrir un aviso cuya dirección es la página en la que ya se está. */
export const AVISO_MISMA_PAGINA = 'mi-portal:aviso-misma-pagina'
