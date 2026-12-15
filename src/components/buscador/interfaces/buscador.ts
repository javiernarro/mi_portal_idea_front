// Buscador de capacitaciones (Javier, 9-dic-2026)
export type VistaBuscador = 'capacitacion' | 'persona'

export interface IFiltrosBuscador {
  vista: VistaBuscador
  texto: string
  empresaId: number | null
  instructorId: number | null
  // Agente capacitador (Javier, 15-dic-2026): id del agente o 'kmex' = impartidas por Komatsu
  agenteId: number | 'kmex' | null
  cursoId: number | null
  modeloId: number | null
  anio: number | null
  tipoCapacitacion: string | null
  modalidad: string | null
  division: string | null
  ubicacionId: number | null
  areaTematicaId: number | null
  ocupacionId: number | null
  desde: Date | null
  hasta: Date | null
  resultado: string | null
  conOrden: string | null
  departamentoId: number | null
  sucursalId: number | null
  tipoEmpleado: string | null
}

export interface IOpcion {
  id: number
  nombre: string
}

export interface IOpcionesBuscador {
  empresas: IOpcion[]
  instructores: IOpcion[]
  agentes: { id: number | 'kmex'; nombre: string }[]
  cursos: IOpcion[]
  modelos: IOpcion[]
  ubicaciones: IOpcion[]
  areasTematicas: IOpcion[]
  ocupaciones: IOpcion[]
  departamentos: IOpcion[]
  sucursales: IOpcion[]
  anios: number[]
}

interface IFilaComun {
  claseId: number
  curso: string
  fechaInicio: string
  fechaFinalizacion: string
  duracion: string
  estatus: string
  instructor: string | null
  agente: string
  empresa: string | null
  tipoCapacitacion: string
  modalidad: string
  division: string
  ubicacion: string | null
  sala: string | null
  modelo: string | null
  areaTematica: string | null
  ocupacion: string | null
  tieneOrden: boolean
}

export interface IFilaCapacitacion extends IFilaComun {
  calificada: boolean
  inscritos: number
  acreditados: number
  noAcreditados: number
}

export interface IFilaPersona extends IFilaComun {
  id: number
  empleadoId: number
  colaborador: string
  numeroEmpleado: string | null
  tipoEmpleado: string
  empresaColaborador: string | null
  departamento: string | null
  sucursal: string | null
  calificacion: number | null
  estado: string
}

export interface IResultadoBuscador {
  vista: VistaBuscador
  total: number
  limite: number
  datos: (IFilaCapacitacion | IFilaPersona)[]
}
