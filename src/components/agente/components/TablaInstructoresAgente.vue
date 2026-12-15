<script setup lang="ts">
// Instructores del agente: viven en empleados (marcados como "instructor de agente") pero no salen en Empleados.
import { ref } from 'vue'
import { verificarPermiso } from '@/guards/verificarPermiso'
import type { IInstructorAgente } from '../interfaces/agente'
import FormularioInstructorAgente from './FormularioInstructorAgente.vue'
import useAccion from '../composables/useAccion'
import { guardarInstructor } from '../services/agente'

const { agenteId, instructores } = defineProps<{ agenteId: number; instructores: IInstructorAgente[] }>()

const visible = ref(false)
const editando = ref<IInstructorAgente | undefined>()
const { mutation, isPending } = useAccion('guardarInstructorAgente', guardarInstructor, ['getAgentes', 'getAgente'])

const abrir = (i?: IInstructorAgente) => {
  editando.value = i ? { ...i, agenteId } : ({ agenteId, activo: true } as IInstructorAgente)
  visible.value = true
}

const guardar = (i: IInstructorAgente) => {
  mutation.mutate({ ...i, agenteId }, { onSuccess: () => (visible.value = false) })
}

const nombre = (i: IInstructorAgente) =>
  [i.primerNombre, i.segundoNombre, i.apellidoPaterno, i.apellidoMaterno].filter(Boolean).join(' ')
</script>

<template>
  <v-datatable :value="instructores" showGridlines size="small" class="p-datatable-sm" responsiveLayout="scroll">
    <template #header>
      <div class="flex justify-between items-center">
        <span class="font-bold">Instructores del agente</span>
        <v-button
          icon="pi pi-plus"
          label="Agregar instructor"
          size="small"
          @click="abrir()"
          v-if="verificarPermiso('Agentes.Modificar')"
        />
      </div>
    </template>
    <template #empty> Este agente todavía no tiene instructores. </template>
    <v-column header="Nombre" sortable sortField="primerNombre">
      <template #body="{ data }: { data: IInstructorAgente }">{{ nombre(data) }}</template>
    </v-column>
    <v-column field="curp" header="CURP" />
    <v-column field="activo" header="Estatus" :style="{ width: '100px' }">
      <template #body="{ data }: { data: IInstructorAgente }">
        <v-tag
          class="w-full"
          :severity="data.activo ? 'success' : 'danger'"
          :value="data.activo ? 'Activo' : 'Desactivado'"
        />
      </template>
    </v-column>
    <v-column header="Acciones" v-if="verificarPermiso('Agentes.Modificar')" :style="{ width: '90px' }">
      <template #body="{ data }: { data: IInstructorAgente }">
        <div class="flex justify-center">
          <v-button icon="pi pi-pencil" severity="warn" size="small" @click="abrir(data)" />
        </div>
      </template>
    </v-column>
  </v-datatable>

  <v-dialog
    v-model:visible="visible"
    :style="{ width: '40%' }"
    :header="editando?.id ? 'Modificar instructor del agente' : 'Agregar instructor del agente'"
    :modal="true"
  >
    <FormularioInstructorAgente
      v-if="visible"
      :instructor="editando"
      :cancelar="() => (visible = false)"
      :guardar="guardar"
      :pendiente="isPending"
    />
  </v-dialog>
</template>

<style scoped></style>
