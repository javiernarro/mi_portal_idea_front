<script setup lang="ts">
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EstadoPunto from '@/components/comunes/EstadoPunto.vue'
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
import { verificarPermiso } from '@/guards/verificarPermiso'
import useUbicaciones from '../composables/useUbicaciones'
import type { IUbicacion } from '../interfaces/ubicacion'
import useEliminar from '../composables/useEliminar'

const { ubicaciones, isLoading: obteniendo, filters } = useUbicaciones()
const { eliminar, isPending } = useEliminar()
</script>

<template>
  <v-datatable
    :value="ubicaciones"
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
        <router-link :to="{ path: 'crear-ubicacion' }" v-if="verificarPermiso('Ubicaciones.Crear')">
          <v-button icon="pi pi-plus" label="Crear ubicación" size="small" />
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
      <template #body="{ data }: { data: IUbicacion }">
        <EstadoPunto :valor="data.estatus" si="Activa" no="Desactivada" />
      </template>
    </v-column>
    <v-column
      header="Acciones"
      v-if="
        verificarPermiso('Ubicaciones.Bitacora') ||
        verificarPermiso('Ubicaciones.Eliminar') ||
        verificarPermiso('Ubicaciones.Modificar')
      "
    >
      <template #body="{ data }: { data: IUbicacion }">
        <div class="flex gap-2 justify-center">
          <router-link
            :to="{ name: 'modificar-ubicacion', params: { id: data.id } }"
            v-if="verificarPermiso('Ubicaciones.Modificar')"
          >
            <v-button icon="pi pi-pencil" severity="warn" size="small" />
          </router-link>
          <router-link
            :to="{ name: 'bitacora-ubicacion', params: { id: data.id } }"
            v-if="verificarPermiso('Ubicaciones.Bitacora')"
          >
            <v-button icon="pi pi-list" size="small" />
          </router-link>
          <v-button
            icon="pi pi-trash"
            severity="danger"
            size="small"
            @click="eliminar(data.id!)"
            :loading="isPending"
            v-if="verificarPermiso('Ubicaciones.Eliminar')"
          />
        </div>
      </template>
    </v-column>
  </v-datatable>
</template>

<style scoped></style>
