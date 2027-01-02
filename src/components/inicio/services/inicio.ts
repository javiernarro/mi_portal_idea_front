import { api_mi_portal } from '@/api'

// Inicio con tablero y Avisos y noticias (Javier, 22-dic-2026)
export interface ProximaClase {
  id: number
  fechaInicio: string
  horaInicio: string | null
  curso: string
  division?: string | null
  ubicacion: string | null
  cupos?: number | null
}

export interface Tablero {
  anio: number
  indicadores: {
    personas: number
    desde: number | null
    participaciones: number
    clases: number
    cursos: number
    acreditadas: number
    acreditacion: number
    horasHombre: number
    horasHombreAnio: number
  }
  participacionesPorAnio: { anio: number; total: number }[]
  proximas: ProximaClase[]
  topCursos: { curso: string; clases: number }[]
  porSucursal: { sucursal: string; personas: number }[]
  calificacion: { total: number; acreditadas: number; porCalificar: number; noAcreditadas: number; porcentaje: number }
}

export interface ClaseRecibida {
  id: number
  fechaInicio: string
  curso: string
  calificacion: number | null
  resultado: 'Acreditada' | 'No acreditada' | 'Por calificar'
}

export interface MisDatos {
  cursos: number
  acreditadas: number
  horas: number
  proximas: ProximaClase[]
  /** false para CLIENTE y personal de otras empresas: no ven los avisos internos */
  veAvisos?: boolean
  recibidas?: ClaseRecibida[]
}

export interface Aviso {
  id: number
  titulo: string
  texto: string | null
  fechaInicio: string
  fechaFin?: string | null
  activo?: number | boolean
}

export interface DatosAviso {
  titulo: string
  texto: string | null
  fechaInicio: string
  fechaFin: string | null
  activo: boolean
}

export const getTablero = async () => (await api_mi_portal.get<Tablero>('/inicio/tablero')).data
export const getMisDatos = async () => (await api_mi_portal.get<MisDatos>('/inicio/mis-datos')).data
export const getAvisosVigentes = async () => (await api_mi_portal.get<Aviso[]>('/avisos/vigentes')).data
export const getAvisos = async () => (await api_mi_portal.get<Aviso[]>('/avisos')).data
export const postAviso = async (datos: DatosAviso) => (await api_mi_portal.post('/avisos', datos)).data
export const putAviso = async (id: number, datos: DatosAviso) => (await api_mi_portal.put(`/avisos/${id}`, datos)).data
export const deleteAviso = async (id: number) => (await api_mi_portal.delete(`/avisos/${id}`)).data
