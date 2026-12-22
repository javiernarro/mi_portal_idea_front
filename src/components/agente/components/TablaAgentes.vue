<script setup lang="ts">
import { verificarPermiso } from '@/guards/verificarPermiso'
import { pregunta } from '@/helper/mensajes'
import { useAgentes } from '../composables/useAgentes'
import useAccion from '../composables/useAccion'
import { deleteAgente } from '../services/agente'
import type { IAgente } from '../interfaces/agente'

const { agentes, isLoading: obteniendo, filters } = useAgentes()
const { mutation, isPending } = useAccion('deleteAgente', deleteAgente)

const eliminar = (id: number) => {
  pregunta('¿Estás seguro?', 'No podrás revertir esto.').then(() => mutation.mutate(id))
}
</script>

<template>
  <v-datatable
    :value="agentes"
    showGridlines
    size="small"
    class="p-datatable-sm"
    responsiveLayout="scroll"
    v-model:filters="filters"
    :globalFilterFields="['razonSocial', 'rfc', 'registroStps']"
    paginator
    :rows="20"
    :rowsPerPageOptions="[20, 40, 60]"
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
        <router-link :to="{ name: 'crear-agente' }" v-if="verificarPermiso('Agentes.Crear')">
          <v-button icon="pi pi-plus" label="Crear agente capacitador" size="small" />
        </router-link>
      </div>
    </template>

    <template #empty> No se encontraron datos. </template>
    <template #loading>
      <div class="flex flex-col items-center justify-center">
        <v-progressspinner />
        <span class="text-3xl! text-white">Cargando datos...</span>
      </div>
    </template>

    <v-column field="id" header="ID" sortable />
    <v-column field="razonSocial" header="Nombre o razón social" sortable />
    <v-column field="registroStps" header="Registro STPS" sortable />
    <v-column field="rfc" header="RFC" sortable />
    <v-column field="instructores" header="Instructores" sortable />
    <v-column field="capacitaciones" header="Capacitaciones" sortable />

    <v-column field="activo" header="Estatus" :style="{ width: '100px' }" sortable>
      <template #body="{ data }: { data: IAgente }">
        <v-tag
          class="w-full"
          :severity="data.activo ? 'success' : 'danger'"
          :value="data.activo ? 'Activo' : 'Desactivado'"
        />
      </template>
    </v-column>

    <v-column
      header="Acciones"
      v-if="
        verificarPermiso('Agentes.Bitacora') ||
        verificarPermiso('Agentes.Eliminar') ||
        verificarPermiso('Agentes.Modificar')
      "
    >
      <template #body="{ data }: { data: IAgente }">
        <div class="flex gap-2 justify-center">
          <router-link
            :to="{ name: 'modificar-agente', params: { id: data.id } }"
            v-if="verificarPermiso('Agentes.Modificar')"
          >
            <v-button icon="pi pi-pencil" severity="warn" size="small" v-tooltip.top="'Modificar e instructores'" />
          </router-link>
          <router-link
            :to="{ name: 'bitacora-agente', params: { id: data.id } }"
            v-if="verificarPermiso('Agentes.Bitacora')"
          >
            <v-button icon="pi pi-list" size="small" />
          </router-link>
          <v-button
            icon="pi pi-trash"
            severity="danger"
            size="small"
            @click="eliminar(data.id!)"
            :loading="isPending"
            v-if="verificarPermiso('Agentes.Eliminar')"
          />
        </div>
      </template>
    </v-column>
  </v-datatable>
</template>

<style scoped></style>
