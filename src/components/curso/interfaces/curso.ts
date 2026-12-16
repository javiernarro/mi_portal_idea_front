import type { IRequerimientoCurso } from './requerimiento_curso'

export interface ICurso {
  id: number
  tipo: 'interno' | 'externo' | ''
  // Javier 10-dic-2026: CEK (presencial o webinar con instructor CEK) o e-learning (Rankmi)
  modalidad: 'cek' | 'elearning'
  nombre: string
  estatus: boolean
  // Javier 15-dic-2026: algunos cursos otorgan licencia con vigencia (p. ej. montacargas 12 meses)
  licenciaMeses?: number | null
  // Javier 16-dic-2026: División del curso; null = sin definir
  division?: 'servicios' | 'ems' | 'almacen' | null
  divisionTexto?: string
  requerimientosCursos: IRequerimientoCurso[]
}
