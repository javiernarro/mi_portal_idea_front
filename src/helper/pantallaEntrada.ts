// Pantalla de entrada (Javier, 22-dic-2026): el logo se muestra mientras se descarga el portal,
// una vez por sesión, y desaparece con un desvanecido de 300 ms. Se queda al menos 700 ms para que no parpadee.
const MINIMO_MS = 700
const inicio = performance.now()

export const ocultarPantallaEntrada = () => {
  const el = document.getElementById('pantalla-entrada')
  try {
    sessionStorage.setItem('mi-portal-entrada', '1')
  } catch {
    /* sin acceso a sessionStorage: se mostrará en cada carga */
  }
  if (!el || document.documentElement.classList.contains('entrada-vista')) {
    el?.remove()
    return
  }
  const espera = Math.max(0, MINIMO_MS - (performance.now() - inicio))
  window.setTimeout(() => {
    el.classList.add('saliendo')
    window.setTimeout(() => el.remove(), 320)
  }, espera)
}
