import { ref, watch } from 'vue'
import { api_mi_portal } from '@/api'
import { actualizarSesion, leerSesion } from '@/helper/sesionLocal'

// Modo oscuro solo de la interfaz. Los PDF (DC-3, certificados) no se ven afectados.
//
// Revisión F12 (Javier, 16-dic-2026, punto 5): la preferencia de cada usuario se guarda en SU CUENTA (servidor),
// ya no en el navegador por número de usuario. Así no quedan en el equipo los ids de quienes lo usaron, y el tema
// sigue a la persona en cualquier computadora.
// - En el navegador solo queda "el último tema usado en este equipo" (sin id), para la pantalla de inicio de sesión
//   y para pintar sin parpadeo antes de que llegue la sesión (public/tema-inicial.js).
// - Predeterminado: CLARO. No se copia el tema del sistema operativo ni del navegador.
const ULTIMO = 'mi-portal-tema'
const ANTERIORES = /^mi-portal-(tema:|modo-oscuro$)/ // claves de versiones anteriores (con id de usuario)
const CLASE = 'app-dark'

const leerUltimo = (): boolean => {
  try {
    return localStorage.getItem(ULTIMO) === 'oscuro'
  } catch {
    return false
  }
}

const guardarUltimo = (valor: boolean) => {
  try {
    localStorage.setItem(ULTIMO, valor ? 'oscuro' : 'claro')
  } catch {
    /* sin acceso a localStorage: el tema solo dura mientras la pagina este abierta */
  }
}

try {
  Object.keys(localStorage)
    .filter((k) => ANTERIORES.test(k))
    .forEach((k) => localStorage.removeItem(k))
} catch {
  /* sin acceso a localStorage */
}

const oscuro = ref<boolean>(leerUltimo())

const aplicar = (valor: boolean) => {
  document.documentElement.classList.toggle(CLASE, valor)
}

aplicar(oscuro.value)
watch(oscuro, aplicar)

/** Al iniciar sesión o abrir el portal con sesión: aplica el tema guardado en la cuenta. */
export const aplicarTemaDelUsuario = () => {
  const s = leerSesion()
  if (!s) return
  oscuro.value = s.tema === 'oscuro'
  guardarUltimo(oscuro.value)
}

/** Al cerrar sesion: la pantalla de inicio conserva el último tema de este equipo. */
export const restablecerTemaClaro = () => {
  oscuro.value = leerUltimo()
}

const useModoOscuro = () => {
  const alternar = () => {
    oscuro.value = !oscuro.value
    guardarUltimo(oscuro.value)
    const tema = oscuro.value ? 'oscuro' : 'claro'
    actualizarSesion({ tema })
    // Solo se escribe cuando la persona cambia el tema (no en cada página)
    if (leerSesion()) api_mi_portal.put('/sesion/tema', { tema }).catch(() => undefined)
  }
  return { oscuro, alternar }
}

export default useModoOscuro
