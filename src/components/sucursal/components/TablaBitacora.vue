<script setup lang="ts">
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
import { useRoute } from 'vue-router'
import useBitacora from '../composables/useBitacora'
import type { IBitacoraSucursal } from '../interfaces/bitacora_sucursal'
import { formatearNombre } from '@/helper/formatearNombre'
const { params } = useRoute()
const { data: bitacora, isLoading: obteniendo } = useBitacora(+params.id!)
</script>

<template>
  <v-datatable
    :value="bitacora"
    showGridlines
    size="small"
    class="p-datatable-sm"
    responsiveLayout="scroll"
    paginator
    :rows="FILAS_POR_PAGINA"
    :rowsPerPageOptions="OPCIONES_FILAS"
    :loading="obteniendo"
  >
    <template #empty>
      <EsqueletoTabla v-if="obteniendo" />
      <template v-else>No hay bitacora de este empleado</template>
    </template>

    <v-column field="id" header="ID"></v-column>
    <v-column field="fecha" header="Fecha"></v-column>
    <v-column field="evento" header="Evento">
      <template #body="{ data }: { data: IBitacoraSucursal }">
        <v-tag :value="data.evento.toUpperCase()" class="w-full" />
      </template>
    </v-column>
    <v-column>
      <template #body="{ data }: { data: IBitacoraSucursal }">
        {{ formatearNombre(data.empleado) }}
      </template>
    </v-column>
  </v-datatable>
</template>

<style scoped></style>
