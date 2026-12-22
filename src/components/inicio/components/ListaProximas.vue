<script setup lang="ts">
import { verificarPermiso } from '@/guards/verificarPermiso'
import router from '@/router'
import type { ProximaClase } from '../services/inicio'

defineProps<{ clases: ProximaClase[]; vacio: string }>()

const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
const dia = (f: string) => Number(f.slice(8, 10))
const mes = (f: string) => MESES[Number(f.slice(5, 7)) - 1] ?? ''
const division = (d?: string | null) => (d === 'ems' ? 'EMS' : d === 'servicios' ? 'Servicios' : d === 'almacen' ? 'Almacén' : '')
const lugar = (c: ProximaClase) => [division(c.division), c.ubicacion].filter(Boolean).join(' · ')

// Abre el calendario de Capacitaciones en el mes de la clase (mismo enlace que usan las notificaciones)
const puedeAbrir = verificarPermiso('Clases.Ver')
const abrir = (c: ProximaClase) => {
  if (puedeAbrir) router.push({ name: 'lista-clases', query: { fecha: c.fechaInicio.slice(0, 10) } })
}
</script>

<template>
  <p v-if="!clases.length" class="text-sm! text-neutral-500 dark:text-zinc-400 m-0 py-4">{{ vacio }}</p>
  <ul v-else class="list-none p-0 m-0 divide-y divide-neutral-200 dark:divide-zinc-700">
    <li
      v-for="c in clases"
      :key="c.id"
      class="flex items-center gap-3 py-2.5"
      :class="puedeAbrir ? 'cursor-pointer group' : ''"
      @click="abrir(c)"
    >
      <div
        class="w-11 shrink-0 rounded-lg bg-[#283d98]/8 dark:bg-[#8ea0f0]/12 text-[#283d98] dark:text-[#8ea0f0] text-center py-1 leading-none"
      >
        <div class="text-lg! font-bold">{{ dia(c.fechaInicio) }}</div>
        <div class="text-[10px]! font-semibold mt-0.5">{{ mes(c.fechaInicio) }}</div>
      </div>
      <div class="min-w-0 flex-1">
        <div
          class="text-sm! font-medium text-neutral-800 dark:text-zinc-100 truncate transition-colors duration-150"
          :class="puedeAbrir ? 'group-hover:text-[#283d98] dark:group-hover:text-[#8ea0f0]' : ''"
        >
          {{ c.curso }}
        </div>
        <div class="text-xs! text-neutral-500 dark:text-zinc-400 truncate">
          {{ lugar(c) || 'Sin ubicación' }}<span v-if="c.horaInicio"> · {{ c.horaInicio.slice(0, 5) }}</span>
        </div>
      </div>
      <span
        v-if="c.cupos !== undefined && c.cupos !== null"
        class="shrink-0 text-xs! font-medium px-2 py-0.5 rounded-full"
        :class="
          c.cupos > 0
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
            : 'bg-neutral-100 text-neutral-500 dark:bg-zinc-700 dark:text-zinc-300'
        "
      >
        {{ c.cupos > 0 ? `${c.cupos} ${c.cupos === 1 ? 'cupo' : 'cupos'}` : 'Sin cupo' }}
      </span>
    </li>
  </ul>
</template>
