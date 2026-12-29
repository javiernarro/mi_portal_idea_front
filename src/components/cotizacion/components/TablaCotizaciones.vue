<script setup lang="ts">
// Lista de cotizaciones: resumen arriba (estilo tarjetas de Inicio), semáforo de estados como selector
// con contador (igual que Capacitaciones) y la tabla con el patrón de Órdenes.
import { computed, ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { FilterMatchMode } from '@primevue/core/api'
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
import { verificarPermiso } from '@/guards/verificarPermiso'
import router from '@/router'
import FormularioCotizacion from './FormularioCotizacion.vue'
import {
  dinero,
  ESTADOS,
  getCotizaciones,
  getResumen,
  PUNTO,
  severidad,
  type Estado,
  type ICotizacion,
} from '../services/cotizacion'

const anioActual = Math.max(2027, new Date().getFullYear())
const anio = ref<number>(anioActual)
const anios = Array.from({ length: anioActual - 2026 }, (_, i) => anioActual - i)
const estado = ref<Estado | 'Todas'>('Todas')
const filters = ref({
  global: { value: null as string | null, matchMode: FilterMatchMode.CONTAINS },
})
const crear = ref(false)

const { data: cotizaciones, isLoading } = useQuery({
  queryKey: ['cotizaciones', 'lista', anio],
  queryFn: () => getCotizaciones(anio.value),
})
const { data: resumen } = useQuery({ queryKey: ['cotizaciones', 'resumen'], queryFn: getResumen })

const conteo = computed(() => {
  const c: Record<string, number> = {}
  for (const x of cotizaciones.value ?? []) c[x.estado] = (c[x.estado] ?? 0) + 1
  return c
})
const opciones = computed(() => [
  {
    id: 'Todas' as const,
    punto: 'bg-[#283d98] dark:bg-[#8ea0f0]',
    numero: cotizaciones.value?.length,
  },
  ...ESTADOS.map((e) => ({ id: e, punto: PUNTO[e], numero: conteo.value[e] ?? 0 })),
])
const filas = computed(() =>
  (cotizaciones.value ?? []).filter((c) => estado.value === 'Todas' || c.estado === estado.value),
)

const enCurso = computed(() =>
  ['Enviada', 'En negociación'].reduce((n, e) => n + (resumen.value?.porEstado[e] ?? 0), 0),
)
const ganadas = computed(() =>
  ['Aceptada', 'Con orden'].reduce((n, e) => n + (resumen.value?.porEstado[e] ?? 0), 0),
)
const fecha = (iso: string | null) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '')
const abrir = (c: ICotizacion) => router.push({ name: 'detalle-cotizacion', params: { id: c.id } })
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-3">
    <section
      class="mov-entrada bg-white dark:bg-zinc-800 rounded-xl shadow-2xs border border-neutral-200/70 dark:border-zinc-700 p-4"
      style="--mov-i: 0"
    >
      <h2
        class="text-xs! font-semibold! uppercase tracking-wider text-neutral-500 dark:text-zinc-400 m-0!"
      >
        En seguimiento
      </h2>
      <div
        class="text-4xl! font-semibold tracking-tight tabular-nums text-[#283d98] dark:text-[#8ea0f0]"
      >
        {{ enCurso }}
      </div>
      <p class="m-0 text-xs! text-neutral-500 dark:text-zinc-400">Enviadas y en negociación</p>
    </section>
    <section
      class="mov-entrada bg-white dark:bg-zinc-800 rounded-xl shadow-2xs border border-neutral-200/70 dark:border-zinc-700 p-4"
      style="--mov-i: 1"
    >
      <h2
        class="text-xs! font-semibold! uppercase tracking-wider text-neutral-500 dark:text-zinc-400 m-0!"
      >
        Por vencer
      </h2>
      <div
        class="text-4xl! font-semibold tracking-tight tabular-nums"
        :class="
          resumen?.porVencer
            ? 'text-orange-600 dark:text-orange-300'
            : 'text-[#283d98] dark:text-[#8ea0f0]'
        "
      >
        {{ resumen?.porVencer ?? 0 }}
      </div>
      <p class="m-0 text-xs! text-neutral-500 dark:text-zinc-400">
        En los próximos 7 días · {{ resumen?.seguimientosAtrasados ?? 0 }} seguimientos atrasados
      </p>
    </section>
    <section
      class="mov-entrada bg-white dark:bg-zinc-800 rounded-xl shadow-2xs border border-neutral-200/70 dark:border-zinc-700 p-4"
      style="--mov-i: 2"
    >
      <h2
        class="text-xs! font-semibold! uppercase tracking-wider text-neutral-500 dark:text-zinc-400 m-0!"
      >
        Aceptadas {{ resumen?.anio }}
      </h2>
      <div
        class="text-4xl! font-semibold tracking-tight tabular-nums text-[#283d98] dark:text-[#8ea0f0]"
      >
        {{ ganadas }}
      </div>
      <p class="m-0 text-xs! text-neutral-500 dark:text-zinc-400">
        {{ resumen?.porEstado['Con orden'] ?? 0 }} ya con orden de trabajo
      </p>
    </section>
    <section
      class="mov-entrada bg-white dark:bg-zinc-800 rounded-xl shadow-2xs border border-neutral-200/70 dark:border-zinc-700 p-4"
      style="--mov-i: 3"
    >
      <h2
        class="text-xs! font-semibold! uppercase tracking-wider text-neutral-500 dark:text-zinc-400 m-0!"
      >
        Importe aceptado {{ resumen?.anio }}
      </h2>
      <template v-if="resumen?.aceptado.length">
        <div
          v-for="a in resumen.aceptado"
          :key="a.moneda"
          class="text-2xl! font-semibold tracking-tight tabular-nums text-[#283d98] dark:text-[#8ea0f0]"
        >
          {{ dinero(a.importe, a.moneda) }}
        </div>
      </template>
      <div v-else class="text-2xl! font-semibold tabular-nums text-[#283d98] dark:text-[#8ea0f0]">
        $ 0.00
      </div>
      <p class="m-0 text-xs! text-neutral-500 dark:text-zinc-400">Antes de IVA</p>
    </section>
  </div>

  <v-datatable
    :value="filas"
    showGridlines
    size="small"
    class="p-datatable-sm"
    responsiveLayout="scroll"
    v-model:filters="filters"
    :globalFilterFields="['folio', 'empresa', 'curso', 'modelos', 'destino', 'instructorPrimario']"
    paginator
    :rows="FILAS_POR_PAGINA"
    :rowsPerPageOptions="OPCIONES_FILAS"
    :loading="isLoading"
    sortField="id"
    :sortOrder="-1"
  >
    <template #header>
      <div class="flex flex-wrap items-center gap-3">
        <v-iconfield class="w-full sm:w-56">
          <v-inputicon><i class="pi pi-search" /></v-inputicon>
          <v-inputtext fluid v-model="filters.global.value" placeholder="Buscar..." />
        </v-iconfield>
        <div class="w-28">
          <v-floatlabel variant="on">
            <v-select inputId="cot-anio" fluid v-model="anio" :options="anios" />
            <label for="cot-anio">Año</label>
          </v-floatlabel>
        </div>
        <nav
          class="flex flex-wrap items-center gap-1 bg-neutral-50 dark:bg-zinc-800 p-1 rounded-lg border border-neutral-200/70 dark:border-zinc-700"
          role="tablist"
          aria-label="Estado de la cotización"
        >
          <button
            v-for="o in opciones"
            :key="o.id"
            type="button"
            role="tab"
            :aria-selected="estado === o.id"
            class="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs! font-medium transition-colors duration-150 cursor-pointer"
            :class="
              estado === o.id
                ? 'bg-white text-neutral-900 shadow-2xs dark:bg-zinc-700 dark:text-zinc-50'
                : 'text-neutral-700 hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-700'
            "
            @click="estado = o.id"
          >
            <span class="w-2.5 h-2.5 rounded-full shadow-2xs" :class="o.punto"></span>
            <span>{{ o.id }}</span>
            <span
              v-if="o.numero !== undefined"
              class="text-[11px]! tabular-nums rounded-full px-1.5 leading-4 bg-neutral-200/80 text-neutral-600 dark:bg-zinc-600 dark:text-zinc-200"
              >{{ o.numero }}</span
            >
          </button>
        </nav>
        <v-button
          v-if="verificarPermiso('Cotizaciones.Crear')"
          class="ml-auto"
          icon="pi pi-plus"
          label="Crear cotización"
          size="small"
          @click="crear = true"
        />
      </div>
    </template>

    <template #empty>
      <EsqueletoTabla v-if="isLoading" />
      <template v-else>No se encontraron datos.</template>
    </template>

    <v-column field="folio" header="Folio" sortable sortField="id">
      <template #body="{ data }: { data: ICotizacion }">
        <span class="tabular-nums whitespace-nowrap">{{ data.folio }}</span
        ><br v-if="data.revision" />
        <span v-if="data.revision" class="ml-1 text-xs! text-neutral-500 dark:text-zinc-400"
          >rev. {{ data.revision }}</span
        >
      </template>
    </v-column>
    <v-column field="fechaEmision" header="Emisión" sortable>
      <template #body="{ data }: { data: ICotizacion }">{{ fecha(data.fechaEmision) }}</template>
    </v-column>
    <v-column field="empresa" header="Empresa" sortable />
    <v-column field="curso" header="Curso" sortable>
      <template #body="{ data }: { data: ICotizacion }">
        {{ data.curso
        }}<span v-if="data.modelos" class="text-neutral-500 dark:text-zinc-400">
          ({{ data.modelos }})</span
        >
      </template>
    </v-column>
    <v-column field="fechaInicio" header="Fechas" sortable>
      <template #body="{ data }: { data: ICotizacion }">
        <span class="whitespace-nowrap">{{
          data.fechaInicio ? `${fecha(data.fechaInicio)} – ${fecha(data.fechaFin)}` : 'Por definir'
        }}</span>
      </template>
    </v-column>
    <v-column field="instructorPrimario" header="Instructor" sortable />
    <v-column field="subtotalMoneda" header="Importe" sortable>
      <template #body="{ data }: { data: ICotizacion }">
        <span class="tabular-nums whitespace-nowrap">{{
          dinero(data.subtotalMoneda, data.moneda)
        }}</span>
      </template>
    </v-column>
    <v-column field="estado" header="Estado" sortable>
      <template #body="{ data }: { data: ICotizacion }">
        <v-tag
          :value="data.estado"
          :severity="severidad(data.estado)"
          class="w-full whitespace-nowrap"
        />
      </template>
    </v-column>
    <v-column header="Acciones">
      <template #body="{ data }: { data: ICotizacion }">
        <div class="flex gap-2 justify-center">
          <v-button
            icon="pi pi-eye"
            size="small"
            severity="info"
            v-tooltip.top="'Ver cotización'"
            aria-label="Ver cotización"
            @click="abrir(data)"
          />
        </div>
      </template>
    </v-column>
  </v-datatable>

  <FormularioCotizacion
    v-model:visible="crear"
    @guardada="(id) => router.push({ name: 'detalle-cotizacion', params: { id } })"
  />
</template>
