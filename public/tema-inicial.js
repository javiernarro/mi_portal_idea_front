// Aplica el último tema usado en este equipo antes de pintar, para que no parpadee.
// El tema de cada usuario se guarda en su cuenta (servidor) y se aplica al llegar la sesión.
// Archivo aparte (no script en línea) para que la Content-Security-Policy no permita scripts en línea.
try {
  if (localStorage.getItem('mi-portal-tema') === 'oscuro') document.documentElement.classList.add('app-dark')
} catch (e) {}
// Pantalla de entrada: solo la primera vez en cada sesión del navegador (pestaña).
try {
  if (sessionStorage.getItem('mi-portal-entrada') === '1') document.documentElement.classList.add('entrada-vista')
} catch (e) {}
