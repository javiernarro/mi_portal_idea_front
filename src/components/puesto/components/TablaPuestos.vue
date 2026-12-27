<script setup lang="ts">
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EstadoPunto from '@/components/comunes/EstadoPunto.vue'
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
import { verificarPermiso } from '@/guards/verificarPermiso'
import usePuestos from '../composables/usePuestos'
import type { IPuesto } from '../interfaces/puesto'
import useEliminar from '../composables/useEliminar'

const { puestos, isLoading: obteniendo, filters } = usePuestos()
const { eliminar, isPending } = useEliminar()
</script>

<template>
  <v-datatable
    :value="puestos"
    showGridlines
    size="small"
    class="p-datatable-sm"
    responsiveLayout="scroll"
    v-model:filters="filters"
    :globalFilterFields="['nombre']"
    paginator
    :rows="FILAS_POR_PAGINA"
    :rowsPerPageOptions="OPCIONES_FILAS"
    :loading="obteniendo"
  >
    <template #header>
      <div class="flex justify-between items-center">
        <v-iconfield>
          <v-inputicon>
            <i class="pi pi-search" />
          </v-inputicon>
          <v-inputtext v-model="filters['global'].value" placeholder="Buscar..." />
        </v-iconfield>
        <router-link :to="{ path: 'crear-puesto' }" v-if="verificarPermiso('Puestos.Crear')">
          <v-button icon="pi pi-plus" label="Crear puesto" size="small" />
        </router-link>
      </div>
    </template>

    <template #empty>
      <EsqueletoTabla v-if="obteniendo" />
      <template v-else>No se encontraron datos.</template>
    </template>

    <v-column field="id" header="ID" sortable />
    <v-column field="nombre" header="Nombre" sortable />

    <v-column field="estatus" header="Estatus" :style="{ width: '100px' }" sortable>
      <template #body="{ data }: { data: IPuesto }">
        <EstadoPunto :valor="data.activo" si="Activo" no="Desactivado" />
      </template>
    </v-column>
    <v-column
      header="Acciones"
      v-if="
        verificarPermiso('Puestos.Bitacora') ||
        verificarPermiso('Puestos.Eliminar') ||
        verificarPermiso('Puestos.Modificar')
      "
    >
      <template #body="{ data }: { data: IPuesto }">
        <div class="flex gap-2 justify-center">
          <router-link
            :to="{ name: 'modificar-puesto', params: { id: data.id } }"
            v-if="verificarPermiso('Puestos.Modificar')"
          >
            <v-button icon="pi pi-pencil" severity="warn" size="small" />
          </router-link>
          <router-link
            :to="{ name: 'bitacora-puesto', params: { id: data.id } }"
            v-if="verificarPermiso('Puestos.Bitacora')"
          >
            <v-button icon="pi pi-list" size="small" />
          </router-link>
          <v-button
            icon="pi pi-trash"
            severity="danger"
            size="small"
            @click="eliminar(data.id!)"
            :loading="isPending"
            v-if="verificarPermiso('Puestos.Eliminar')"
          />
        </div>
      </template>
    </v-column>
  </v-datatable>
</template>

<style scoped></style>
