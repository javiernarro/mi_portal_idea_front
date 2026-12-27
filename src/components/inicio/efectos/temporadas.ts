// Efectos de temporada en la bienvenida de Inicio (Javier, 24-dic-2026).
// Cada efecto sale solo en sus fechas (fecha local del equipo). Fuera de ellas no se dibuja nada.

export type IdTemporada =
  | 'navidad'
  | 'anonuevo'
  | 'bandera'
  | 'seguridad'
  | 'madres'
  | 'maestro'
  | 'patrias'
  | 'halloween'
  | 'muertos'

interface Temporada {
  id: IdTemporada
  nombre: string
  // Mes (1-12) y día, inclusivos
  desde: [number, number]
  hasta: [number, number]
}

export const TEMPORADAS: Temporada[] = [
  { id: 'anonuevo', nombre: 'Año nuevo', desde: [1, 1], hasta: [1, 6] },
  { id: 'bandera', nombre: 'Día de la Bandera', desde: [2, 24], hasta: [2, 24] },
  {
    id: 'seguridad',
    nombre: 'Día Mundial de la Seguridad y Salud en el Trabajo',
    desde: [4, 28],
    hasta: [4, 28],
  },
  { id: 'madres', nombre: 'Día de las Madres', desde: [5, 10], hasta: [5, 10] },
  { id: 'maestro', nombre: 'Día del Maestro', desde: [5, 15], hasta: [5, 15] },
  { id: 'patrias', nombre: 'Fiestas patrias', desde: [9, 13], hasta: [9, 16] },
  { id: 'halloween', nombre: 'Halloween', desde: [10, 30], hasta: [10, 31] },
  { id: 'muertos', nombre: 'Día de Muertos', desde: [11, 1], hasta: [11, 2] },
  { id: 'navidad', nombre: 'Navidad', desde: [12, 1], hasta: [12, 31] },
]

/** Temporada que corresponde a una fecha, o null si ese día no hay efecto. */
export function temporadaDe(fecha: Date): IdTemporada | null {
  const clave = (fecha.getMonth() + 1) * 100 + fecha.getDate()
  const t = TEMPORADAS.find(
    (x) => clave >= x.desde[0] * 100 + x.desde[1] && clave <= x.hasta[0] * 100 + x.hasta[1],
  )
  return t ? t.id : null
}

/** Para revisar un efecto fuera de su fecha: Inicio con ?temporada=<id> (solo cambia el dibujo de la bienvenida). */
export function temporadaForzada(busqueda: string): IdTemporada | null {
  const v = new URLSearchParams(busqueda).get('temporada')
  return TEMPORADAS.some((t) => t.id === v) ? (v as IdTemporada) : null
}

export const nombreTemporada = (id: IdTemporada) =>
  TEMPORADAS.find((t) => t.id === id)?.nombre ?? ''

// Javier (27-dic-2026): la animación sale encendida en cada inicio de sesión. Si la persona la apaga, solo
// dura esa sesión (en esta pestaña); al volver a iniciar sesión, o al abrir de nuevo el navegador, sale encendida.
export const CLAVE_EFECTO = 'inicioEfectoTemporada'

export const leerEfectoGuardado = (): string | null => {
  try {
    return sessionStorage.getItem(CLAVE_EFECTO)
  } catch {
    return null
  }
}

export const guardarEfecto = (valor: string) => {
  try {
    sessionStorage.setItem(CLAVE_EFECTO, valor)
  } catch {
    /* sin almacenamiento: solo dura esta visita */
  }
}

/** Al iniciar sesión: la animación vuelve a salir encendida. También limpia lo que se guardaba antes para siempre. */
export const olvidarEfectoTemporada = () => {
  for (const almacen of [() => sessionStorage, () => localStorage]) {
    try {
      almacen().removeItem(CLAVE_EFECTO)
    } catch {
      /* sin almacenamiento */
    }
  }
}
