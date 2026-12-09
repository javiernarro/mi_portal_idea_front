<script setup lang="ts">
import useJerarquia from '../composables/useJerarquia'
import { useRoute } from 'vue-router'
import { nextTick, watch } from 'vue'

const { params } = useRoute()

const { arbol, id, idInicial, sinRelaciones, isLoading, error, iniciar, seleccionarid, volverAlInicio } =
  useJerarquia()
iniciar(+params.id!)

// Con mucha gente a cargo el organigrama es ancho: centra la vista en la persona consultada.
watch(arbol, async () => {
  await nextTick()
  document.querySelector('[data-persona-jerarquia]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
})
</script>

<template>
  <div>
    <!-- Estado de carga -->
    <div v-if="isLoading" class="p-4 text-center">
      <v-skeleton class="mb-2"></v-skeleton>
      <v-skeleton width="10rem" class="mx-auto"></v-skeleton>
      <p class="text-gray-500 mt-2">Cargando jerarquía...</p>
    </div>

    <!-- Estado de error -->
    <div v-else-if="error" class="p-4 text-center text-red-600">
      <v-icon name="fa-exclamation-triangle" class="mb-2"></v-icon>
      <p>Error al cargar la jerarquía</p>
      <p class="text-sm text-gray-500">{{ error.message }}</p>
    </div>

    <!-- Sin datos -->
    <div v-else-if="!arbol" class="p-4 text-center text-gray-500">
      <v-icon name="fa-users" class="mb-2"></v-icon>
      <p>No se encontró jerarquía para este empleado</p>
    </div>

    <!-- Contenido principal -->
    <div v-else>
      <div class="sticky left-0 flex mb-2" v-if="id !== idInicial">
        <v-button
          label="Volver a la persona inicial"
          icon="pi pi-replay"
          size="small"
          text
          @click="volverAlInicio()"
        />
      </div>

      <v-organizationchart :value="arbol">
        <template #default="slotProps">
          <div
            class="flex flex-col justify-center items-center gap-3"
            :data-persona-jerarquia="slotProps.node.rol === 'persona' ? '' : undefined"
          >
            <span>{{ slotProps.node.empresa }}</span>
            <span :class="{ 'font-bold': slotProps.node.rol === 'persona' }">{{ slotProps.node.label }}</span>
            <span v-if="!slotProps.node.activo" class="text-sm text-gray-500">(Inactivo)</span>
            <span v-if="slotProps.node.rol === 'jefe'" class="text-sm text-gray-500">Jefe directo</span>
            <span v-if="slotProps.node.rol === 'persona' && slotProps.node.numGente" class="text-sm text-gray-500">
              {{ slotProps.node.numGente }} a cargo
            </span>
            <v-button
              icon="pi pi-caret-up"
              size="small"
              v-tooltip.bottom="'Subir en el organigrama'"
              @click="seleccionarid(slotProps.node.data)"
              v-if="slotProps.node.rol === 'jefe'"
            />
            <v-button
              icon="pi pi-caret-down"
              size="small"
              v-tooltip.bottom="'Ver su personal a cargo'"
              @click="seleccionarid(slotProps.node.data)"
              v-if="slotProps.node.rol === 'gente' && slotProps.node.numGente > 0"
            />
          </div>
        </template>
      </v-organizationchart>

      <p v-if="sinRelaciones" class="text-center text-gray-500 mt-4">
        Esta persona no tiene jefe ni personal a cargo registrados.
      </p>
    </div>
  </div>
</template>
<style scoped></style>
