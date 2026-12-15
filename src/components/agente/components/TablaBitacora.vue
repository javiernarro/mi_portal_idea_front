<script setup lang="ts">
import { useRoute } from 'vue-router'
import type { IBitacoraAgente } from '../interfaces/agente'
import { formatearNombre } from '@/helper/formatearNombre'
import { useBitacora } from '../composables/useAgentes'
const { params } = useRoute()
const { data: bitacora } = useBitacora(+params.id!)
</script>

<template>
  <v-datatable
    :value="bitacora"
    showGridlines
    size="small"
    class="p-datatable-sm"
    responsiveLayout="scroll"
  >
    <template #empty> No hay bitacora de este agente </template>

    <v-column field="id" header="ID"></v-column>
    <v-column field="fecha" header="Fecha"></v-column>
    <v-column field="evento" header="Evento">
      <template #body="{ data }: { data: IBitacoraAgente }">
        <v-tag :value="data.evento.toUpperCase()" class="w-full" />
      </template>
    </v-column>
    <v-column>
      <template #body="{ data }: { data: IBitacoraAgente }">
        {{ data.empleado ? formatearNombre(data.empleado) : '' }}
      </template>
    </v-column>
  </v-datatable>
</template>

<style scoped></style>
