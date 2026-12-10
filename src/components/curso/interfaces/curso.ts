import type { IRequerimientoCurso } from './requerimiento_curso'

export interface ICurso {
  id: number
  tipo: 'interno' | 'externo' | ''
  // Javier 10-dic-2026: CEK (presencial o webinar con instructor CEK) o e-learning (Rankmi)
  modalidad: 'cek' | 'elearning'
  nombre: string
  estatus: boolean
  requerimientosCursos: IRequerimientoCurso[]
}
