import { leerSesion } from '@/helper/sesionLocal'

/** La sesión abierta (en memoria, pedida al servidor al abrir el portal) o false. */
export const verificarEmpleado = async () => leerSesion() ?? false
