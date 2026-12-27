import SwalBase from 'sweetalert2'

/*
  Avisos emergentes con el diseño del portal (Javier, 27-dic-2026): botón "Aceptar" en el azul de la marca
  y "Cancelar" como texto rojo. La animación de entrada se queda como viene de fábrica.
  Los colores y la forma de los botones están en assets/main.css (sección SweetAlert2).
*/
const Swal = SwalBase.mixin({
  confirmButtonText: 'Aceptar',
  cancelButtonText: 'Cancelar',
})

export default Swal
