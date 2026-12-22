<script setup lang="ts">
// Ventana de pasos para procesos largos (Javier, 22-dic-2026). Se abre y se cierra desde helper/pasos.ts.
import { estadoPasos as e } from '@/helper/pasos'
</script>

<template>
  <v-dialog
    :visible="e.visible"
    modal
    :closable="false"
    :draggable="false"
    :showHeader="false"
    :style="{ width: '32rem' }"
    :breakpoints="{ '640px': '92vw' }"
    aria-live="polite"
  >
    <div class="pt-5">
      <h2 class="text-lg! font-semibold! m-0! text-neutral-800 dark:text-zinc-100">{{ e.titulo }}</h2>
      <p v-if="e.subtitulo" class="m-0 mt-0.5 text-xs! text-neutral-500 dark:text-zinc-400">{{ e.subtitulo }}</p>

      <ol class="list-none p-0 m-0 mt-4 flex flex-col gap-2.5">
        <li v-for="(p, i) in e.pasos" :key="p" class="flex items-center gap-3 text-sm!">
          <span
            v-if="i < e.actual"
            class="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0"
            aria-label="Hecho"
            ><i class="pi pi-check text-[10px]!"></i
          ></span>
          <span
            v-else-if="i === e.actual"
            class="w-5 h-5 rounded-full border-2 border-[#283d98]/20 border-t-[#283d98] dark:border-[#8ea0f0]/25 dark:border-t-[#8ea0f0] animate-spin shrink-0 pasos-giro"
            aria-label="En curso"
          ></span>
          <span v-else class="w-5 h-5 rounded-full border-2 border-neutral-300 dark:border-zinc-600 shrink-0" aria-label="Pendiente"></span>
          <span
            :class="
              i <= e.actual ? 'text-neutral-800 dark:text-zinc-100' : 'text-neutral-400 dark:text-zinc-500'
            "
            >{{ p }}<span v-if="i === e.actual && e.detalle"> {{ e.detalle }}</span></span
          >
        </li>
      </ol>

      <div v-if="e.avance !== null" class="mt-4">
        <div class="h-1.5 rounded-full bg-neutral-200 dark:bg-zinc-700 overflow-hidden">
          <div
            class="h-full rounded-full bg-[#283d98] dark:bg-[#8ea0f0] transition-[width] duration-300 ease-out"
            :style="{ width: `${e.avance}%` }"
          ></div>
        </div>
        <div class="text-right text-xs! text-neutral-500 dark:text-zinc-400 mt-1 tabular-nums">{{ e.avance }} %</div>
      </div>
    </div>
  </v-dialog>
</template>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .pasos-giro {
    animation-duration: 2s;
  }
}
</style>
