<script setup lang="ts">
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EstadoPunto from '@/components/comunes/EstadoPunto.vue'
// "¿Te sirvió?" y dudas de los usuarios sobre cada video (Javier, 16-dic-2026). Se muestran como texto.
import { useQuery } from '@tanstack/vue-query'
import moment from 'moment'
import { ref } from 'vue'
import { FilterMatchMode } from '@primevue/core/api'
import { getOpiniones, putAtendida, type Opinion } from '../services/tutoriales'

const { data, isLoading, refetch } = useQuery({ queryKey: ['opinionesTutoriales'], queryFn: getOpiniones })
const filters = ref({ global: { value: null as string | null, matchMode: FilterMatchMode.CONTAINS } })
const atender = async (o: Opinion) => {
  await putAtendida(o.id)
  await refetch()
}
</script>

<template>
  <v-datatable
    :value="data ?? []"
    :loading="isLoading"
    dataKey="id"
    showGridlines
    size="small"
    class="p-datatable-sm"
    responsiveLayout="scroll"
    rowHover
    v-model:filters="filters"
    :globalFilterFields="['nombre', 'numero', 'perfil', 'video', 'duda']"
    paginator
    :rows="FILAS_POR_PAGINA"
    :rowsPerPageOptions="OPCIONES_FILAS"
  >
    <template #header>
      <v-iconfield>
        <v-inputicon>
          <i class="pi pi-search" />
        </v-inputicon>
        <v-inputtext v-model="filters['global'].value" placeholder="Buscar..." />
      </v-iconfield>
    </template>
    <template #empty> No se encontraron datos. </template>
    <template #loading>
      <div class="flex flex-col items-center justify-center">
        <v-progressspinner />
        <span class="text-3xl! text-white">Cargando datos...</span>
      </div>
    </template>

    <v-column field="fecha" header="Fecha" sortable>
      <template #body="{ data: o }">{{ moment(o.fecha).format('DD/MM/YYYY HH:mm') }}</template>
    </v-column>
    <v-column field="numero" header="Número de empleado" sortable />
    <v-column field="nombre" header="Nombre" sortable />
    <v-column field="perfil" header="Perfil" sortable />
    <v-column field="video" header="Video" sortable />
    <v-column field="util" header="¿Le sirvió?" sortable>
      <template #body="{ data: o }">
        <EstadoPunto v-if="o.util !== null" :valor="Number(o.util)" />
      </template>
    </v-column>
    <v-column field="duda" header="Duda">
      <template #body="{ data: o }"><span class="whitespace-pre-line">{{ o.duda }}</span></template>
    </v-column>
    <v-column field="atendida" header="Estatus" sortable>
      <template #body="{ data: o }">
        <v-tag v-if="o.duda" class="w-full" :severity="Number(o.atendida) ? 'success' : 'warn'" :value="Number(o.atendida) ? 'Atendida' : 'Pendiente'" />
      </template>
    </v-column>
    <v-column header="Acciones">
      <template #body="{ data: o }">
        <div class="flex gap-2 justify-center">
          <v-button
            v-if="o.duda && !Number(o.atendida)"
            icon="pi pi-check"
            size="small"
            v-tooltip.top="'Marcar como atendida'"
            @click="atender(o)"
          />
        </div>
      </template>
    </v-column>
  </v-datatable>
</template>

<style scoped></style>
