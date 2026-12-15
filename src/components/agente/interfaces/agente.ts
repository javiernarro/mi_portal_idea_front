// Agentes capacitadores externos (Javier, 15-dic-2026)
import type { IEmpleado } from '@/components/empleado/interfaces/empleado'

export interface IInstructorAgente {
  id?: number
  agenteId: number
  primerNombre: string
  segundoNombre?: string | null
  apellidoPaterno: string
  apellidoMaterno?: string | null
  curp?: string | null
  activo?: boolean
}

export interface IAgente {
  id?: number
  razonSocial: string
  registroStps?: string | null
  rfc?: string | null
  activo: boolean
  /** En la lista: cuántos instructores y capacitaciones tiene */
  instructores?: number | IInstructorAgente[]
  capacitaciones?: number
}

export interface IBitacoraAgente {
  id: number
  evento: string
  fecha: Date
  agenteId: number
  empleadoId: number
  empleado: IEmpleado
}

/** Para la lista "Impartida por" de Crear capacitación */
export interface IAgenteActivo {
  id: number
  razonSocial: string
  registroStps: string | null
  instructores: { id: number; primerNombre: string; segundoNombre?: string; apellidoPaterno: string; apellidoMaterno?: string }[]
}
