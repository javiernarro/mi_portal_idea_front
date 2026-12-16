// Carga de DC-3 y diplomas del agente (Javier, 15-dic-2026)
export type TipoDocumento = 'DC3' | 'DIPLOMA'
export type Coincidencia = 'CURP' | 'NOMBRE' | 'NINGUNA'

export interface IPropuesta {
  pagina: number
  nombreLeido: string | null
  curpLeida: string | null
  claseEmpleadoId: number | null
  coincidencia: Coincidencia
  avisos: string[]
  fuera: { empleadoId: number; nombre: string } | null
}

export interface IAlumnoAgente {
  claseEmpleadoId: number
  idUsuario: string | null
  nombre: string
  curp?: string | null
}

export interface IFirmaRepresentante {
  rol: 'empresa' | 'empleados'
  titulo: string
  nombre: string | null
  tieneFirma: boolean
  hojasConNombre: number
}

export interface IAnalisis {
  cargaId: number
  tipo: TipoDocumento
  paginas: number
  /** El PDF no parece del tipo elegido (por ejemplo, el informe final en lugar del DC-3). */
  aviso: string | null
  propuestas: IPropuesta[]
  alumnos: IAlumnoAgente[]
  yaTienen: number[]
  firmas: IFirmaRepresentante[]
}

export interface IAsignacion {
  pagina: number
  claseEmpleadoId?: number | null
  inscribirEmpleadoId?: number | null
}

export interface IConfirmacion {
  claseId: number
  cargaId: number
  firmar: boolean
  asignaciones: IAsignacion[]
  empresaX?: number
  empresaY?: number
  empleadosX?: number
  empleadosY?: number
}

export interface IDocumentoGuardado {
  id: number
  tipo: TipoDocumento
  pagina: number
  asignadoPor: string
  firmado: boolean
  cargaId: number
  createdAt: string
}

export interface IDocumentosClase {
  clase: {
    id: number
    curso: string
    agente: string
    fechaInicio: string
    fechaFinalizacion: string
    calificada: boolean
    archivos: boolean
    finalizada: boolean
    representanteEmpresa: string | null
    representanteEmpleados: string | null
  }
  alumnos: {
    claseEmpleadoId: number
    idUsuario: string | null
    nombre: string
    aprobado: boolean
    documentos: IDocumentoGuardado[]
  }[]
  cargas: {
    id: number
    tipo: TipoDocumento
    nombre: string
    paginas: number
    estado: 'REVISION' | 'CONFIRMADA'
    firmada: boolean
    createdAt: string
    confirmadaEn: string | null
  }[]
}
