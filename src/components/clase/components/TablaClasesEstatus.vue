<script setup lang="ts">
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
// Lista de una pestaña de Capacitaciones (Javier, 22-dic-2026). El servidor filtra y pagina, y solo manda las
// columnas de la tabla (revisión te5t: antes se pedían todas las clases y se filtraban aquí, tardaba ~4 s).
import { computed, ref } from 'vue'
import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import moment from 'moment'
import router from '@/router'
import { verificarPermiso } from '@/guards/verificarPermiso'
import { getClasesPestana, type FilaPestanaClase } from '../services/clase'

export type Pestana = 'pendientes' | 'enCurso' | 'porCalificar' | 'finalizadas'

const props = defineProps<{ pestana: Pestana }>()

const pagina = ref(0)
const tamano = ref(15)

// Empieza con "getClases" para que se actualice junto con el calendario al crear, modificar o eliminar
const { data, isLoading, isFetching } = useQuery({
  queryKey: ['getClases', 'pestana', computed(() => props.pestana), pagina, tamano],
  queryFn: () => getClasesPestana(props.pestana, pagina.value, tamano.value),
  placeholderData: keepPreviousData,
})
const filas = computed(() => data.value?.filas ?? [])
const total = computed(() => data.value?.total ?? 0)
const alPaginar = (e: { page: number; rows: number }) => {
  pagina.value = e.page
  tamano.value = e.rows
}

const fecha = (f: unknown) => (f ? moment(String(f).slice(0, 10)).format('DD/MM/YYYY') : '')
const hora = (h: unknown) => (h ? String(h).slice(0, 5) : '')
const rango = (c: FilaPestanaClase) => {
  const a = fecha(c.fechaInicio)
  const b = fecha(c.fechaFinalizacion)
  return b && b !== a ? `${a} al ${b}` : a
}

// Mismos colores que el semáforo del calendario
const etiqueta = computed(() => {
  switch (props.pestana) {
    case 'pendientes':
      return { texto: 'Programado', clase: 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200' }
    case 'enCurso':
      return { texto: 'En curso', clase: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200' }
    case 'porCalificar':
      return { texto: 'Por calificar', clase: 'bg-violet-50 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200' }
    default:
      return { texto: 'Finalizada', clase: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200' }
  }
})

const puedeCalificar = verificarPermiso('Clases.Calificar')
const verDetalle = (id: number) => router.push({ name: 'ver-clase', params: { id } })
const calificar = (id: number) => router.push({ name: 'calificar-clase', params: { id } })
</script>

<template>
  <v-datatable
    :value="filas"
    :loading="isLoading || isFetching"
    lazy
    :totalRecords="total"
    :first="pagina * tamano"
    dataKey="id"
    size="small"
    paginator
    :rows="tamano"
    :rowsPerPageOptions="[15, 30, 50]"
    rowHover
    class="cursor-pointer"
    @page="alPaginar"
    @row-click="verDetalle($event.data.id)"
  >
    <template #empty><EsqueletoTabla v-if="isLoading" /><template v-else>No hay capacitaciones en esta pestaña.</template></template>
    <v-column header="Clase" style="width: 6rem">
      <template #body="{ data: c }"><span class="font-mono">#{{ c.id }}</span></template>
    </v-column>
    <v-column header="Curso">
      <template #body="{ data: c }">{{ c.curso || 'Clase' }}</template>
    </v-column>
    <v-column header="Fecha">
      <template #body="{ data: c }">{{ rango(c) }}</template>
    </v-column>
    <v-column header="Horario">
      <template #body="{ data: c }">{{ hora(c.horaInicio) }} - {{ hora(c.horaFinalizacion) }}</template>
    </v-column>
    <v-column header="Estado">
      <template #body>
        <span class="text-xs! font-medium px-2 py-0.5 rounded-full" :class="etiqueta.clase">{{ etiqueta.texto }}</span>
      </template>
    </v-column>
    <v-column v-if="pestana === 'porCalificar' && puedeCalificar" header="" style="width: 9rem">
      <template #body="{ data: c }">
        <v-button label="Calificar" icon="pi pi-check" size="small" text @click.stop="calificar(c.id)" />
      </template>
    </v-column>
  </v-datatable>
</template>
