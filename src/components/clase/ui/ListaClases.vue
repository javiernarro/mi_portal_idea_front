<script setup lang="ts">
// Capacitaciones (Javier, 22-dic-2026; ajuste en revisión te5t): el semáforo de estatus del calendario es
// también el selector de vista, con su contador. "Calendario" es la vista inicial; cada estatus abre su lista.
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

const opciones = computed(() => [
  { id: 'pendientes' as const, texto: 'Programado', punto: 'bg-sky-500 dark:bg-sky-400', numero: conteo.value?.pendientes },
  { id: 'enCurso' as const, texto: 'En curso', punto: 'bg-orange-500 dark:bg-orange-400', numero: conteo.value?.enCurso },
  { id: 'porCalificar' as const, texto: 'Por calificar', punto: 'bg-purple-500 dark:bg-purple-400', numero: conteo.value?.porCalificar },
  { id: 'finalizadas' as const, texto: 'Finalizada', punto: 'bg-green-500 dark:bg-green-400', numero: conteo.value?.finalizadas },
])
</script>

<template>
  <v-card>
    <template #title></template>
    <template #content>
      <CalendarioClases v-if="activa === 'calendario'">
        <template #selector>
          <nav
            class="selector flex flex-wrap items-center gap-1 bg-neutral-50 dark:bg-zinc-800 p-1 rounded-lg border border-neutral-200/70 dark:border-zinc-700"
            role="tablist"
            aria-label="Vista de capacitaciones"
          >
            <button
              v-for="o in opciones"
              :key="o.id"
              type="button"
              role="tab"
              :aria-selected="false"
              class="opcion flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs! font-medium text-neutral-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-700 transition-colors duration-150 cursor-pointer"
              :title="`Ver la lista: ${o.texto}`"
              @click="activa = o.id"
            >
              <span class="w-2.5 h-2.5 rounded-full shadow-2xs" :class="o.punto"></span>
              <span>{{ o.texto }}</span>
              <span
                v-if="o.numero !== undefined"
                class="text-[11px]! tabular-nums rounded-full px-1.5 leading-4 bg-neutral-200/80 text-neutral-600 dark:bg-zinc-700 dark:text-zinc-300"
                >{{ o.numero.toLocaleString('es-MX') }}</span
              >
            </button>
          </nav>
        </template>
      </CalendarioClases>

      <template v-else>
        <header
          class="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-zinc-900 border border-neutral-200/90 dark:border-zinc-700 shadow-2xs rounded-xl px-4 py-2 mb-2"
        >
          <v-button icon="pi pi-calendar" label="Calendario" text size="small" severity="secondary" @click="activa = 'calendario'" />
          <nav
            class="flex flex-wrap items-center gap-1 bg-neutral-50 dark:bg-zinc-800 p-1 rounded-lg border border-neutral-200/70 dark:border-zinc-700"
            role="tablist"
            aria-label="Vista de capacitaciones"
          >
            <button
              v-for="o in opciones"
              :key="o.id"
              type="button"
              role="tab"
              :aria-selected="activa === o.id"
              class="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs! font-medium transition-colors duration-150 cursor-pointer"
              :class="
                activa === o.id
                  ? 'bg-white text-neutral-900 shadow-2xs dark:bg-zinc-700 dark:text-zinc-50'
                  : 'text-neutral-700 hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-700'
              "
              @click="activa = o.id"
            >
              <span class="w-2.5 h-2.5 rounded-full shadow-2xs" :class="o.punto"></span>
              <span>{{ o.texto }}</span>
              <span
                v-if="o.numero !== undefined"
                class="text-[11px]! tabular-nums rounded-full px-1.5 leading-4 bg-neutral-200/80 text-neutral-600 dark:bg-zinc-600 dark:text-zinc-200"
                >{{ o.numero.toLocaleString('es-MX') }}</span
              >
            </button>
          </nav>
          <span class="w-[110px] hidden md:block" aria-hidden="true"></span>
        </header>
        <TablaClasesEstatus :key="activa" :pestana="activa" />
      </template>
    </template>
  </v-card>

  <router-view />
</template>
