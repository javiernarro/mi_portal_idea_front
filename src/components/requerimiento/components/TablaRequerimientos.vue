<script setup lang="ts">
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EstadoPunto from '@/components/comunes/EstadoPunto.vue'
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
import { verificarPermiso } from '@/guards/verificarPermiso'
import useEliminar from '../composables/useEliminar'
import useRequeriminetos from '../composables/useRequerimientos'
import type { PropsTabla } from '../interface/props'
import type { IRequerimiento } from '../interface/requerimineto'

defineProps<PropsTabla>()

const { requerimientos, isLoading: obteniendo, filters } = useRequeriminetos()
const { eliminar } = useEliminar()
</script>

<template>
  <v-datatable
    :value="requerimientos"
    showGridlines
    size="small"
    class="p-datatable-sm"
    responsiveLayout="scroll"
    v-model:filters="filters"
    :globalFilterFields="['clave', 'nombre']"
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
        <router-link
          :to="{ path: 'crear-requerimiento' }"
          v-if="modulo && verificarPermiso('Requerimientos.Crear')"
        >
          <v-button icon="pi pi-plus" label="Crear requerimiento" size="small" />
        </router-link>
      </div>
    </template>

    <template #empty>
      <EsqueletoTabla v-if="obteniendo" />
      <template v-else>No se encontraron datos.</template>
    </template>

    <v-column field="id" header="ID" sortable />
    <v-column field="clave" header="Clave" sortable />
    <v-column field="nombre" header="Nombre" sortable />
    <v-column field="tipo" header="Tipo" sortable>
      <template #body="{ data }: { data: IRequerimiento }">
        <v-tag
          :value="data.tipo"
          :severity="data.tipo === 'empleado' ? 'info' : 'warn'"
          class="w-full!"
        />
      </template>
    </v-column>
    <v-column field="estatus" header="Estatus" sortable>
      <template #body="{ data }: { data: IRequerimiento }">
        <EstadoPunto :valor="data.estatus" si="Activo" no="Inactivo" />
      </template>
    </v-column>
    <v-column
      header="Acciones"
      :exportable="false"
      v-if="
        verificarPermiso('Requerimientos.Bitacora') ||
        verificarPermiso('Requerimientos.Eliminar') ||
        verificarPermiso('Requerimientos.Modificar')
      "
    >
      <template #body="{ data }: { data: IRequerimiento }">
        <div class="flex gap-2 justify-center">
          <router-link
            :to="{ name: 'modificar-requerimiento', params: { id: data.id } }"
            v-if="modulo && verificarPermiso('Requerimientos.Modificar')"
          >
            <v-button icon="pi pi-pencil" severity="warn" size="small" />
          </router-link>
          <router-link
            :to="{ name: 'bitacora-requerimiento', params: { id: data.id } }"
            v-if="modulo && verificarPermiso('Requerimientos.Bitacora')"
          >
            <v-button icon="pi pi-list" size="small" />
          </router-link>
          <v-button
            icon="pi pi-trash"
            severity="danger"
            size="small"
            @click="eliminar(data.id)"
            v-if="modulo && verificarPermiso('Requerimientos.Eliminar')"
          />
          <v-button
            icon="pi pi-plus"
            size="small"
            @click="seleccionarRequerimiento?.(data)"
            v-if="!modulo"
          />
        </div>
      </template>
    </v-column>
  </v-datatable>
</template>

<style scoped></style>
