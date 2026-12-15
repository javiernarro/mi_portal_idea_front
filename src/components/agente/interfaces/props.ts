import type { IAgente, IInstructorAgente } from './agente'

export interface Props {
  agente?: IAgente
  cancelar: () => void
  guardar: (agente: IAgente) => void
  pendiente: boolean
}

export interface PropsInstructor {
  instructor?: IInstructorAgente
  cancelar: () => void
  guardar: (instructor: IInstructorAgente) => void
  pendiente: boolean
}
