import { ref } from 'vue'
import type { AxiosInstance } from 'axios'

// Barra fina de progreso arriba de la pantalla (Javier, 22-dic-2026).
// Se enciende al cambiar de pantalla o mientras haya consultas al servidor, y solo si tardan más de 150 ms,
// para que en lo rápido no parpadee. Solo cuenta solicitudes: no cambia ni intercepta respuestas.
const RETRASO_MS = 150
const pendientes = ref(0)
export const progresoVisible = ref(false)
let temporizador: number | undefined

const actualizar = () => {
  if (pendientes.value > 0) {
    if (!progresoVisible.value && temporizador === undefined) {
      temporizador = window.setTimeout(() => {
        temporizador = undefined
        if (pendientes.value > 0) progresoVisible.value = true
      }, RETRASO_MS)
    }
  } else {
    if (temporizador !== undefined) window.clearTimeout(temporizador)
    temporizador = undefined
    progresoVisible.value = false
  }
}

export const iniciarProgreso = () => {
  pendientes.value++
  actualizar()
}

export const terminarProgreso = () => {
  pendientes.value = Math.max(0, pendientes.value - 1)
  actualizar()
}

/** Cuenta las solicitudes de una instancia de axios. Devuelve la respuesta o el error sin tocarlos. */
export const registrarProgresoAxios = (api: AxiosInstance) => {
  api.interceptors.request.use((config) => {
    iniciarProgreso()
    return config
  })
  api.interceptors.response.use(
    (respuesta) => {
      terminarProgreso()
      return respuesta
    },
    (error) => {
      terminarProgreso()
      return Promise.reject(error)
    },
  )
}
