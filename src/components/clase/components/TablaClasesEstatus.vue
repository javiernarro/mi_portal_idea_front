<script setup lang="ts">
// Lista de una pestaña de Capacitaciones (Javier, 22-dic-2026). Usa la misma consulta por estatus que ya
// existía en el servidor; "Por calificar" son las finalizadas sin calificaciones y sin agente externo.
import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import moment from 'moment'
import router from '@/router'
import { verificarPermiso } from '@/guards/verificarPermiso'
import { getClases } from '../services/clase'
import type { IClase } from '../interfaces/clase'

export type Pestana = 'pendientes' | 'enCurso' | 'porCalificar' | 'finalizadas'

const props = defineProps<{ pestana: Pestana }>()

const estatusServidor = computed(() =>
  props.pestana === 'pendientes' ? 'pendiente' : props.pestana === 'enCurso' ? 'en curso' : 'finalizada',
)

// Empieza con "getClases" para que se actualice junto con el calendario al crear, modificar o eliminar
const { data, isLoading } = useQuery({
  queryKey: ['getClases', 'pestana', estatusServidor],
  queryFn: () => getClases('', '', estatusServidor.value),
})

const porCalificar = (c: IClase) => !c.calificada && !c.agenteId
const filas = computed(() => {
  let lista = data.value ?? []
  if (props.pestana === 'porCalificar') lista = lista.filter(porCalificar)
  else if (props.pestana === 'finalizadas') lista = lista.filter((c) => !porCalificar(c))
  const orden = props.pestana === 'pendientes' || props.pestana === 'enCurso' ? 1 : -1
  return [...lista].sort((a, b) => orden * (String(a.fechaInicio).localeCompare(String(b.fechaInicio)) || a.id - b.id))
})

const fecha = (f: unknown) => (f ? moment(String(f).slice(0, 10)).format('DD/MM/YYYY') : '')
const hora = (h: unknown) => (h ? String(h).slice(0, 5) : '')
const rango = (c: IClase) => {
  const a = fecha(c.fechaInicio)
  const b = fecha(c.fechaFinalizacion)
  return b && b !== a ? `${a} al ${b}` : a
}

const etiqueta = computed(() => {
  switch (props.pestana) {
    case 'pendientes':
      return { texto: 'Pendiente', clase: 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200' }
    case 'enCurso':
      return { texto: 'En curso', clase: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200' }
    case 'porCalificar':
      return { texto: 'Por calificar', clase: 'bg-orange-50 text-orange-800 dark:bg-orange-950/60 dark:text-orange-200' }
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
    :loading="isLoading"
    dataKey="id"
    size="small"
    paginator
    :rows="15"
    :rowsPerPageOptions="[15, 30, 50]"
    rowHover
    class="cursor-pointer"
    @row-click="verDetalle($event.data.id)"
  >
    <template #empty>No hay capacitaciones en esta pestaña.</template>
    <v-column header="Clase" style="width: 6rem">
      <template #body="{ data: c }"><span class="font-mono">#{{ c.id }}</span></template>
    </v-column>
    <v-column header="Curso">
      <template #body="{ data: c }">{{ c.curso?.nombre || 'Clase' }}</template>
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
