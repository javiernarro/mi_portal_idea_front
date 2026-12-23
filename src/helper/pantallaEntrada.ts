// Pantalla de entrada (Javier, 22-dic-2026; ajuste en revisión te5t): el logo NO se muestra al abrir el sitio,
// solo justo después de iniciar sesión, mientras se abre el Inicio. Se queda al menos 700 ms para que no
// parpadee y desaparece con un desvanecido de 300 ms.
const MINIMO_MS = 700
let inicio = 0
let temporizador: number | undefined

const elemento = () => document.getElementById('pantalla-entrada')

export const mostrarPantallaEntrada = () => {
  const el = elemento()
  if (!el) return
  window.clearTimeout(temporizador)
  inicio = performance.now()
  el.classList.remove('saliendo')
  el.classList.add('visible')
  // Respaldo: nunca se queda tapando el portal más de 8 s
  temporizador = window.setTimeout(ocultarPantallaEntrada, 8000)
}

export const ocultarPantallaEntrada = () => {
  const el = elemento()
  if (!el || !el.classList.contains('visible')) return
  window.clearTimeout(temporizador)
  const espera = Math.max(0, MINIMO_MS - (performance.now() - inicio))
  temporizador = window.setTimeout(() => {
    el.classList.add('saliendo')
    temporizador = window.setTimeout(() => el.classList.remove('visible', 'saliendo'), 320)
  }, espera)
}
