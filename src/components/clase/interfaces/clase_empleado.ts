import type { IEmpleado } from '@/components/empleado/interfaces/empleado'
import type { IClase } from './clase'

export interface IClaseEmpleado {
  id?: number
  claseId: number
  clase?: IClase
  empleadoId: number
  empleado?: IEmpleado
  calificacion?: number
  aprobado?: boolean
  comentarios?: string
  aceptarComentarios?: boolean
  // DC-3 / diploma del agente capacitador (Javier, 15-dic-2026)
  documentos?: { id: number; tipo: 'DC3' | 'DIPLOMA' }[]
  createdAt?: Date
  updatedAt?: Date
}
