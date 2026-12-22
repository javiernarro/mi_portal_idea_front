import { reactive } from 'vue'

// Procesos largos con pasos (Javier, 22-dic-2026): una sola ventana para todo el portal que dice qué se
// está haciendo (DC-3 en .zip, Excel). Solo informa: no cambia ni detiene el proceso.
export interface EstadoPasos {
  visible: boolean
  titulo: string
  subtitulo: string
  pasos: string[]
  actual: number
  detalle: string
  avance: number | null
}

export const estadoPasos = reactive<EstadoPasos>({
  visible: false,
  titulo: '',
  subtitulo: '',
  pasos: [],
  actual: 0,
  detalle: '',
  avance: null,
})

// Si el proceso termina antes de este tiempo, la ventana ni se asoma (evita parpadeos)
const ESPERA_MOSTRAR_MS = 400
let temporizador: number | undefined

export const iniciarPasos = (titulo: string, pasos: string[], subtitulo = '') => {
  window.clearTimeout(temporizador)
  Object.assign(estadoPasos, { titulo, subtitulo, pasos, actual: 0, detalle: '', avance: null, visible: false })
  temporizador = window.setTimeout(() => (estadoPasos.visible = true), ESPERA_MOSTRAR_MS)
}

/** Marca el paso en curso (los anteriores quedan como hechos). avance: 0 a 100, o null si no se sabe. */
export const avanzarPaso = (indice: number, detalle = '', avance: number | null = null) => {
  estadoPasos.actual = indice
  estadoPasos.detalle = detalle
  estadoPasos.avance = avance === null ? null : Math.max(0, Math.min(100, Math.round(avance)))
}

export const terminarPasos = () => {
  window.clearTimeout(temporizador)
  estadoPasos.visible = false
}

/** Envuelve un proceso: la ventana se cierra siempre, termine bien o con error. */
export const conPasos = async <T>(titulo: string, pasos: string[], proceso: () => Promise<T>, subtitulo = '') => {
  iniciarPasos(titulo, pasos, subtitulo)
  try {
    return await proceso()
  } finally {
    terminarPasos()
  }
}

/** Pasos de un Excel que arma el servidor: espera la respuesta y luego muestra lo descargado. */
export const PASOS_EXCEL = ['Armando el archivo en el servidor', 'Descargando el archivo']
export const progresoDescarga = (e: { loaded: number; total?: number }) =>
  avanzarPaso(1, '', e.total ? (e.loaded / e.total) * 100 : null)
