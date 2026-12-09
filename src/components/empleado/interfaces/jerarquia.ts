import type { IEmpleado } from './empleado'

/** Relación jefe (padre) - persona (hijo), tabla jerarquias. */
export interface IJerarquia {
  id: number
  padreId: number
  padre: IEmpleado
  hijoId: number
  hijo: IEmpleado
}

/** Persona dentro del organigrama (Javier 9-dic-2026: ver hacia arriba y hacia abajo). */
export interface INodoJerarquia {
  id: number
  primerNombre: string
  segundoNombre: string | null
  apellidoPaterno: string
  apellidoMaterno: string | null
  empresaId: number | null
  empresa: string | null
  activo: number
  numGente: number
  tieneJefe: number
}

export interface IOrganigrama {
  persona: INodoJerarquia | null
  jefe: INodoJerarquia | null
  gente: INodoJerarquia[]
}
