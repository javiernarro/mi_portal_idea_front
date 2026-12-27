<script setup lang="ts">
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EstadoPunto from '@/components/comunes/EstadoPunto.vue'
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
import { verificarPermiso } from '@/guards/verificarPermiso'
import useCargos from '../composables/useCargos'
import type { ICargo } from '../interfaces/cargo'
import useEliminar from '../composables/useEliminar'

const { cargos, isLoading: obteniendo, filters } = useCargos()
const { eliminar } = useEliminar()
</script>

<template>
  <v-datatable
    :value="cargos"
    showGridlines
    size="small"
    class="p-datatable-sm"
    responsiveLayout="scroll"
    v-model:filters="filters"
    :globalFilterFields="['codigo', 'nombre']"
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
        <router-link :to="{ path: 'crear-cargo' }" v-if="verificarPermiso('Cargos.Crear')">
          <v-button icon="pi pi-plus" label="Crear cargo" size="small" />
        </router-link>
      </div>
    </template>

    <template #empty>
      <EsqueletoTabla v-if="obteniendo" />
      <template v-else>No se encontraron datos.</template>
    </template>

    <v-column field="id" header="ID" sortable />
    <v-column field="codigo" header="Código" sortable />
    <v-column field="nombre" header="Nombre" sortable />
    <v-column header="Estatus" sortable>
      <template #body="{ data }: { data: ICargo }">
        <EstadoPunto :valor="data.activo" si="Activo" no="Inactivo" />
      </template>
    </v-column>

    <v-column
      header="Acciones"
      :exportable="false"
      v-if="
        verificarPermiso('Cargos.Bitacora') ||
        verificarPermiso('Cargos.Eliminar') ||
        verificarPermiso('Cargos.Modificar')
      "
    >
      <template #body="{ data }: { data: ICargo }">
        <div class="flex gap-2 justify-center">
          <router-link
            :to="{ name: 'modificar-cargo', params: { id: data.id } }"
            v-if="verificarPermiso('Cargos.Modificar')"
          >
            <v-button icon="pi pi-pencil" severity="warn" size="small" />
          </router-link>
          <router-link
            :to="{ name: 'bitacora-cargo', params: { id: data.id } }"
            v-if="verificarPermiso('Cargos.Bitacora')"
          >
            <v-button icon="pi pi-list" size="small" />
          </router-link>
          <v-button
            icon="pi pi-trash"
            severity="danger"
            size="small"
            @click="eliminar(data.id)"
            v-if="verificarPermiso('Cargos.Eliminar')"
          />
        </div>
      </template>
    </v-column>
  </v-datatable>
</template>

<style scoped></style>
