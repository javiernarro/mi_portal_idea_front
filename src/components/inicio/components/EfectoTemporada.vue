<script setup lang="ts">
// Efecto de temporada en la bienvenida de Inicio (Javier, 24-dic-2026): nieve, año nuevo, Día de la Bandera,
// seguridad, Día de las Madres, Día del Maestro, fiestas patrias, Halloween y Día de Muertos.
// Se repite solo cada año en las mismas fechas, sin calendario que mantener, y sale ENCENDIDO para todos.
// Va detrás del texto. El ícono de la esquina lo apaga o lo enciende; la elección se recuerda en el navegador
// solo para esa temporada de ese año: el año siguiente vuelve a salir encendido. Con "Reducir movimiento" en
// el equipo empieza apagado (accesibilidad) y se puede encender con el ícono.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { iniciarEfecto } from '../efectos/motor'
import { nombreTemporada, temporadaDe, temporadaForzada } from '../efectos/temporadas'

const id = temporadaForzada(window.location.search) ?? temporadaDe(new Date())
const lienzo = ref<HTMLCanvasElement | null>(null)
const CLAVE = 'inicioEfectoTemporada'

const leer = (): string | null => {
  try {
    return localStorage.getItem(CLAVE)
  } catch {
    return null
  }
}
const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
// Se guarda "apagado:<temporada>:<año>" o "encendido:<temporada>:<año>"; otra temporada u otro año = encendido
const marca = `${id}:${new Date().getFullYear()}`
const guardado = leer()
const encendido = ref(
  id
    ? guardado === `apagado:${marca}`
      ? false
      : guardado === `encendido:${marca}`
        ? true
        : !quieto
    : false,
)
const esNieve = id === 'navidad' || id === 'anonuevo'
const etiqueta = computed(
  () =>
    `${encendido.value ? 'Apagar' : 'Encender'} animación de ${nombreTemporada(id ?? 'navidad')}`,
)

let detener: (() => void) | null = null
const aplicar = () => {
  detener?.()
  detener = null
  const c = lienzo.value
  if (id && encendido.value && c?.parentElement) detener = iniciarEfecto(c, c.parentElement, id)
}
const alternar = () => {
  encendido.value = !encendido.value
  try {
    localStorage.setItem(CLAVE, `${encendido.value ? 'encendido' : 'apagado'}:${marca}`)
  } catch {
    /* sin almacenamiento local: solo dura esta visita */
  }
}
watch(encendido, aplicar)
onMounted(aplicar)
onBeforeUnmount(() => detener?.())
</script>

<template>
  <template v-if="id">
    <canvas ref="lienzo" class="efecto-temporada" aria-hidden="true"></canvas>
    <button
      type="button"
      class="efecto-icono"
      :class="{ apagado: !encendido }"
      :aria-label="etiqueta"
      :aria-pressed="encendido"
      v-tooltip.left="etiqueta"
      @click="alternar"
    >
      <svg
        v-if="esNieve"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
      >
        <path d="M12 2v20M4.9 6l14.2 12M19.1 6 4.9 18M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5" />
      </svg>
      <svg v-else viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" />
      </svg>
    </button>
  </template>
</template>

<style scoped>
.efecto-temporada {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}
.efecto-icono {
  position: absolute;
  z-index: 3;
  right: 0.6rem;
  bottom: 0.6rem;
  width: 1.9rem;
  height: 1.9rem;
  display: grid;
  place-items: center;
  border-radius: 9999px;
  background: rgb(255 255 255 / 0.14);
  color: #fff;
  cursor: pointer;
  transition:
    background-color 0.2s,
    opacity 0.2s;
}
.efecto-icono:hover {
  background: rgb(255 255 255 / 0.26);
}
.efecto-icono:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}
.efecto-icono.apagado {
  opacity: 0.55;
}
.efecto-icono svg {
  width: 1rem;
  height: 1rem;
}
</style>
