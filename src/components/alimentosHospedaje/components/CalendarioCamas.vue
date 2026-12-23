<script setup lang="ts">
// Calendario de camas (vista semana). Refero (Javier, 23-dic-2026): una barra por estancia que cruza sus noches,
// con el nombre una sola vez y "N noches"; las noches libres en blanco ("+ Reservar" al pasar el puntero);
// fuera de servicio rayado en diagonal; columna de hoy resaltada como en el calendario de capacitaciones.
import { computed } from 'vue'
import type { EstadoCama, ICama, IHabitacion, IReserva } from '../interfaces/alimentosHospedaje'
import { ESTILO_ESTADO, TIPO_CAMA } from '../helpers/estados'
import { DIAS_CORTOS, diaSemana, fechaCorta, hoyISO } from '../helpers/fechas'

const props = defineProps<{
  camas: ICama[]
  habitacionPorId: Map<string, IHabitacion>
  fechas: string[]
  estado: (camaId: string, noche: string) => EstadoCama
  reservaEn: (camaId: string, noche: string) => IReserva | undefined
  seleccionada: string | null
  noche: string
}>()

const emit = defineEmits<{ seleccionar: [camaId: string, noche: string] }>()

// Noches de domingo a sabado (en estancias de varias semanas se duerme el fin de semana)
const noches = computed(() => props.fechas)
const hoy = hoyISO()

// Barra de cada estado: franja izquierda del color de la leyenda, relleno tenue
const BARRA: Partial<Record<EstadoCama, string>> = {
  RESERVADA:
    'border-amber-300 border-l-amber-500 bg-amber-50 text-amber-900 hover:border-amber-400 dark:border-amber-800 dark:border-l-amber-400 dark:bg-amber-950/60 dark:text-amber-100',
  OCUPADA:
    'border-blue-300 border-l-blue-500 bg-blue-50 text-blue-900 hover:border-blue-400 dark:border-blue-800 dark:border-l-blue-400 dark:bg-blue-950/60 dark:text-blue-100',
  FUERA_SERVICIO: 'barra-rayada border-neutral-300 border-l-neutral-400 text-neutral-600 dark:border-zinc-600 dark:border-l-zinc-400 dark:text-zinc-300',
}

interface Tramo {
  inicio: number // índice de la primera noche
  largo: number
  estado: EstadoCama
  reserva?: IReserva
}

// Noches de toda la estancia (aunque siga en otra semana)
const nochesEstancia = (r: IReserva) =>
  Math.max(1, Math.round((Date.parse(r.salidaFecha.slice(0, 10)) - Date.parse(r.entradaFecha.slice(0, 10))) / 86400000))

const nombreCorto = (r?: IReserva) => {
  if (!r?.huespedNombre) return ''
  return r.huespedNombre.split(' ').slice(0, 2).join(' ')
}

// Agrupa noches seguidas de la misma estancia (o del mismo bloqueo) en un solo tramo
const tramosDe = (camaId: string): Tramo[] => {
  const lista: Tramo[] = []
  noches.value.forEach((n, i) => {
    const e = props.estado(camaId, n)
    const r = e === 'RESERVADA' || e === 'OCUPADA' ? props.reservaEn(camaId, n) : undefined
    const ultimo = lista[lista.length - 1]
    const mismo =
      ultimo &&
      ultimo.estado === e &&
      ultimo.inicio + ultimo.largo === i &&
      (BARRA[e] !== undefined) &&
      (r ? ultimo.reserva?.id === r.id : !ultimo.reserva)
    if (mismo) ultimo.largo++
    else lista.push({ inicio: i, largo: 1, estado: e, reserva: r })
  })
  return lista
}

const filas = computed(() =>
  props.camas
    .filter((c) => props.habitacionPorId.get(c.habitacionId)?.tipo !== 'bodega')
    .map((c) => {
      const h = props.habitacionPorId.get(c.habitacionId)!
      return { cama: c, habitacion: h.nombre, vip: h.tipo === 'vip', tramos: tramosDe(c.id) }
    }),
)

const columnas = computed(() => `minmax(150px, 170px) repeat(${noches.value.length}, minmax(76px, 1fr))`)

// Al dar clic en una barra se elige la noche marcada si cae dentro; si no, la primera de la estancia
const nocheDeTramo = (t: Tramo) => {
  const i = noches.value.indexOf(props.noche)
  return i >= t.inicio && i < t.inicio + t.largo ? props.noche : noches.value[t.inicio]!
}
const elegido = (camaId: string, t: Tramo) =>
  props.seleccionada === camaId && noches.value.indexOf(props.noche) >= t.inicio && noches.value.indexOf(props.noche) < t.inicio + t.largo
</script>

<template>
  <div class="camas max-h-[600px] overflow-auto rounded-md border border-neutral-200 dark:border-zinc-700">
    <div class="grid min-w-max" :style="{ gridTemplateColumns: columnas }">
      <!-- Encabezado -->
      <div class="encabezado sticky left-0 z-30 px-3 py-2 font-semibold text-sm! bg-neutral-50 dark:bg-zinc-800 border-b border-r border-neutral-200 dark:border-zinc-700">
        Habitación
      </div>
      <div
        v-for="n in noches"
        :key="`h-${n}`"
        class="encabezado z-20 text-center py-1.5 border-b border-r last:border-r-0 border-neutral-200 dark:border-zinc-700"
        :class="[
          n === hoy ? 'bg-[#eef1fc] dark:bg-[#2c3150]' : 'bg-neutral-50 dark:bg-zinc-800',
          n === noche ? 'text-[#283d98] dark:text-[#8ea0f0]' : '',
        ]"
      >
        <div class="text-xs! font-bold">{{ DIAS_CORTOS[diaSemana(n)] }}</div>
        <div class="text-xs!">{{ fechaCorta(n) }}</div>
      </div>

      <!-- Renglones -->
      <template v-for="f in filas" :key="f.cama.id">
        <div class="sticky left-0 z-10 px-3 py-1.5 bg-white dark:bg-zinc-900 border-b border-r border-neutral-200 dark:border-zinc-700">
          <div class="text-sm! font-medium leading-tight">{{ f.habitacion }}</div>
          <div class="text-xs! text-neutral-500 dark:text-zinc-400 leading-tight">
            {{ f.vip ? 'Habitación completa' : `Cama ${f.cama.numero} · ${TIPO_CAMA[f.cama.tipo]}` }}
          </div>
        </div>
        <div class="relative border-b border-neutral-200 dark:border-zinc-700" :style="{ gridColumn: `span ${noches.length}` }">
          <!-- Fondo: columna de hoy -->
          <div class="absolute inset-0 grid pointer-events-none" :style="{ gridTemplateColumns: `repeat(${noches.length}, 1fr)` }" aria-hidden="true">
            <div
              v-for="n in noches"
              :key="`f-${n}`"
              class="border-r last:border-r-0 border-neutral-100 dark:border-zinc-800"
              :class="n === hoy ? 'bg-[#eef1fc]/70 dark:bg-[#8ea0f0]/8' : ''"
            ></div>
          </div>
          <div class="relative grid h-full p-1 gap-1" :style="{ gridTemplateColumns: `repeat(${noches.length}, 1fr)` }">
            <template v-for="t in f.tramos" :key="`${f.cama.id}-${t.inicio}`">
              <!-- Estancia o fuera de servicio: una sola barra -->
              <button
                v-if="BARRA[t.estado]"
                type="button"
                class="h-8 min-w-0 flex items-center justify-between gap-2 rounded-md border border-l-[3px] px-2 text-xs! cursor-pointer transition-colors duration-150"
                :class="[BARRA[t.estado], elegido(f.cama.id, t) ? 'ring-2 ring-[#283d98] dark:ring-[#8ea0f0]' : '']"
                :style="{ gridColumn: `${t.inicio + 1} / span ${t.largo}` }"
                :title="`${ESTILO_ESTADO[t.estado].label}${t.reserva?.huespedNombre ? ' · ' + t.reserva.huespedNombre : ''}`"
                @click="emit('seleccionar', f.cama.id, nocheDeTramo(t))"
              >
                <span class="truncate font-medium text-xs!">{{ t.reserva ? nombreCorto(t.reserva) : ESTILO_ESTADO[t.estado].label }}</span>
                <span v-if="t.reserva && t.largo > 1" class="shrink-0 opacity-75 text-xs! tabular-nums">{{ nochesEstancia(t.reserva) }} noches</span>
              </button>
              <!-- Noche libre: en blanco; al pasar el puntero, "+ Reservar" -->
              <button
                v-else-if="t.estado === 'DISPONIBLE'"
                type="button"
                class="libre h-8 rounded-md border border-transparent text-xs! cursor-pointer text-transparent hover:text-[#283d98] dark:hover:text-[#8ea0f0] hover:border-dashed hover:border-[#283d98]/40 dark:hover:border-[#8ea0f0]/40 transition-colors duration-150"
                :class="seleccionada === f.cama.id && noches[t.inicio] === noche ? 'ring-2 ring-[#283d98] dark:ring-[#8ea0f0] text-[#283d98]! dark:text-[#8ea0f0]!' : ''"
                :style="{ gridColumn: `${t.inicio + 1} / span 1` }"
                title="Disponible"
                @click="emit('seleccionar', f.cama.id, noches[t.inicio]!)"
              >
                + Reservar
              </button>
              <!-- No asignable -->
              <button
                v-else
                type="button"
                class="h-8 rounded-md bg-neutral-50 dark:bg-zinc-800/60 cursor-pointer"
                :style="{ gridColumn: `${t.inicio + 1} / span 1` }"
                :title="ESTILO_ESTADO[t.estado].label"
                @click="emit('seleccionar', f.cama.id, noches[t.inicio]!)"
              ></button>
            </template>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.encabezado {
  position: sticky;
  top: 0;
}
.encabezado.sticky.left-0 {
  left: 0;
}
.barra-rayada {
  background: repeating-linear-gradient(135deg, #f5f5f5 0 6px, #e5e5e5 6px 12px);
}
:global(.app-dark .barra-rayada) {
  background: repeating-linear-gradient(135deg, #27272a 0 6px, #1f1f23 6px 12px);
}
</style>
