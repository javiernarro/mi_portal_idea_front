<script setup lang="ts">
import router from '@/router'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import EsqueletoFormulario from '@/components/esqueletos/EsqueletoFormulario.vue'
import type { IAgente, IInstructorAgente } from '../interfaces/agente'
import FormularioAgente from '../components/FormularioAgente.vue'
import TablaInstructoresAgente from '../components/TablaInstructoresAgente.vue'
import { useAgente } from '../composables/useAgentes'
import useAccion from '../composables/useAccion'
import { updateAgente } from '../services/agente'

const visible = ref<boolean>(true)
const { params } = useRoute()
const { agente, isLoading } = useAgente(+params.id!)
const { mutation, isSuccess, isPending } = useAccion('updateAgente', updateAgente, ['getAgentes', 'getAgente'])

const instructores = computed(() =>
  Array.isArray(agente.value.instructores) ? (agente.value.instructores as IInstructorAgente[]) : [],
)

const cancelar = () => {
  visible.value = false
}

const guardar = (a: IAgente) => {
  mutation.mutate(a)
}

watch(isSuccess, (payload) => {
  if (payload) visible.value = false
})
</script>

<template>
  <v-dialog
    v-model:visible="visible"
    :style="{ width: '60%' }"
    v-on:after-hide="router.back()"
    header="Modificar agente capacitador"
    :modal="true"
  >
    <EsqueletoFormulario v-if="isLoading || !agente.id" />
    <div v-else class="grid grid-cols-1 gap-5">
      <FormularioAgente :agente="agente" :cancelar="cancelar" :guardar="guardar" :pendiente="isPending" />
      <TablaInstructoresAgente :agenteId="agente.id!" :instructores="instructores" />
    </div>
  </v-dialog>
</template>

<style scoped></style>
