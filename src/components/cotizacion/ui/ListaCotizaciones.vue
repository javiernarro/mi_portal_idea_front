<script setup lang="ts">
// Cotizaciones de cursos foráneos: tres vistas en el mismo selector que usa el resto del portal.
import { computed, ref } from 'vue'
import { verificarPermiso } from '@/guards/verificarPermiso'
import TablaCotizaciones from '../components/TablaCotizaciones.vue'
import GestionCartas from '../components/GestionCartas.vue'
import ParametrosCotizador from '../components/ParametrosCotizador.vue'
import EtiquetaTipoCambio from '../components/EtiquetaTipoCambio.vue'

const vistas = computed(() =>
  [
    { id: 'cotizaciones' as const, texto: 'Cotizaciones', icono: 'pi pi-file-edit', ver: true },
    { id: 'cartas' as const, texto: 'Cartas descriptivas', icono: 'pi pi-book', ver: true },
    {
      id: 'parametros' as const,
      texto: 'Parámetros',
      icono: 'pi pi-sliders-h',
      ver: verificarPermiso('Cotizaciones.Parametros'),
    },
  ].filter((v) => v.ver),
)
const activa = ref<'cotizaciones' | 'cartas' | 'parametros'>('cotizaciones')
</script>

<template>
  <v-card>
    <template #title></template>
    <template #content>
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <nav
          class="inline-flex flex-wrap items-center gap-1 bg-neutral-50 dark:bg-zinc-800 p-1 rounded-lg border border-neutral-200/70 dark:border-zinc-700"
          role="tablist"
          aria-label="Vista de cotizaciones"
        >
          <button
            v-for="v in vistas"
            :key="v.id"
            type="button"
            role="tab"
            :aria-selected="activa === v.id"
            class="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs! font-medium transition-colors duration-150 cursor-pointer"
            :class="
              activa === v.id
                ? 'bg-white text-neutral-900 shadow-2xs dark:bg-zinc-700 dark:text-zinc-50'
                : 'text-neutral-700 hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-700'
            "
            @click="activa = v.id"
          >
            <i :class="v.icono" class="text-xs!" aria-hidden="true"></i>
            <span>{{ v.texto }}</span>
          </button>
        </nav>
        <EtiquetaTipoCambio />
      </div>
      <TablaCotizaciones v-if="activa === 'cotizaciones'" />
      <GestionCartas v-else-if="activa === 'cartas'" />
      <ParametrosCotizador v-else />
    </template>
  </v-card>

  <router-view />
</template>
