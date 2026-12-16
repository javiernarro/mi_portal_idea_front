import type { IEmpleado } from '@/components/empleado/interfaces/empleado'
import { formatearNombre } from '@/helper/formatearNombre'
import { leerSesion } from '@/helper/sesionLocal'

export const nombreEmpleado = async () => {
  const s = leerSesion()
  return s ? formatearNombre(s.data as unknown as IEmpleado) : ''
}
