<script setup lang="ts">
// Javier (2-ene-2027): CLIENTE y personal de otras empresas ven en Inicio sus capacitaciones recibidas
// en lugar de los avisos internos. Mismo estilo que "Mis próximas capacitaciones".
import type { ClaseRecibida } from '../services/inicio'

defineProps<{ clases: ClaseRecibida[] }>()

const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
const dia = (f: string) => Number(f.slice(8, 10))
const mes = (f: string) => MESES[Number(f.slice(5, 7)) - 1] ?? ''
const anio = (f: string) => f.slice(0, 4)

// Mismos colores de la dona de calificación de Inicio
const COLOR: Record<ClaseRecibida['resultado'], string> = {
  Acreditada: 'bg-[#283d98]/10 text-[#283d98] dark:bg-[#8ea0f0]/15 dark:text-[#8ea0f0]',
  'No acreditada': 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
  'Por calificar': 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
}
</script>

<template>
  <p v-if="!clases.length" class="text-sm! text-neutral-500 dark:text-zinc-400 m-0 py-4">Todavía no tienes capacitaciones terminadas.</p>
  <ul v-else class="list-none p-0 m-0 divide-y divide-neutral-200 dark:divide-zinc-700">
    <li v-for="c in clases" :key="c.id" class="flex items-center gap-3 py-2.5">
      <div
        class="w-11 shrink-0 rounded-lg bg-[#283d98]/8 dark:bg-[#8ea0f0]/12 text-[#283d98] dark:text-[#8ea0f0] text-center py-1 leading-none"
      >
        <div class="text-lg! font-bold">{{ dia(c.fechaInicio) }}</div>
        <div class="text-[10px]! font-semibold mt-0.5">{{ mes(c.fechaInicio) }}</div>
      </div>
      <div class="min-w-0 flex-1">
        <div class="text-sm! font-medium text-neutral-800 dark:text-zinc-100 truncate">{{ c.curso }}</div>
        <div class="text-xs! text-neutral-500 dark:text-zinc-400 truncate">
          {{ anio(c.fechaInicio) }}<span v-if="c.calificacion !== null"> · Calificación {{ c.calificacion }}</span>
        </div>
      </div>
      <span class="shrink-0 text-xs! font-medium px-2 py-0.5 rounded-full" :class="COLOR[c.resultado]">{{ c.resultado }}</span>
    </li>
  </ul>
</template>
