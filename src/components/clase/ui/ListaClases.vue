<script setup lang="ts">
// Pestañas con contadores (Javier, 22-dic-2026): el calendario sigue igual en su pestaña;
// las demás muestran la lista de cada estatus con su número.
import { computed, ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import CalendarioClases from '../components/CalendarioClases.vue'
import TablaClasesEstatus, { type Pestana } from '../components/TablaClasesEstatus.vue'
import { getConteoEstatusClases } from '../services/clase'

const activa = ref<'calendario' | Pestana>('calendario')

const { data: conteo } = useQuery({
  queryKey: ['getClases', 'conteo-estatus'],
  queryFn: getConteoEstatusClases,
})

const pestanas = computed(() => [
  { id: 'calendario' as const, texto: 'Calendario', numero: null },
  { id: 'pendientes' as const, texto: 'Pendientes', numero: conteo.value?.pendientes },
  { id: 'enCurso' as const, texto: 'En curso', numero: conteo.value?.enCurso },
  { id: 'porCalificar' as const, texto: 'Por calificar', numero: conteo.value?.porCalificar },
  { id: 'finalizadas' as const, texto: 'Finalizadas', numero: conteo.value?.finalizadas },
])
</script>

<template>
  <nav
    class="inline-flex flex-wrap gap-1 bg-white dark:bg-zinc-800 rounded-full p-1 mb-3 shadow-2xs"
    role="tablist"
    aria-label="Vista de capacitaciones"
  >
    <button
      v-for="p in pestanas"
      :key="p.id"
      type="button"
      role="tab"
      :aria-selected="activa === p.id"
      class="flex items-center gap-2 rounded-full px-4 py-1.5 text-sm! transition-colors duration-200 cursor-pointer"
      :class="
        activa === p.id
          ? 'bg-[#283d98] text-white dark:bg-[#8ea0f0] dark:text-zinc-900'
          : 'text-neutral-700 hover:bg-neutral-100 dark:text-zinc-200 dark:hover:bg-zinc-700'
      "
      @click="activa = p.id"
    >
      {{ p.texto }}
      <span
        v-if="p.numero !== null && p.numero !== undefined"
        class="text-[11px]! tabular-nums rounded-full px-1.5 leading-4"
        :class="activa === p.id ? 'bg-white/20' : 'bg-neutral-200/80 text-neutral-600 dark:bg-zinc-700 dark:text-zinc-300'"
        >{{ p.numero.toLocaleString('es-MX') }}</span
      >
    </button>
  </nav>

  <v-card>
    <template #title></template>
    <template #content>
      <CalendarioClases v-if="activa === 'calendario'" />
      <TablaClasesEstatus v-else :key="activa" :pestana="activa" />
    </template>
  </v-card>

  <router-view />
</template>

<style scoped></style>
