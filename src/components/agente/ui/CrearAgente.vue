<script setup lang="ts">
import router from '@/router'
import { ref, watch } from 'vue'
import type { IAgente } from '../interfaces/agente'
import FormularioAgente from '../components/FormularioAgente.vue'
import useAccion from '../composables/useAccion'
import { postAgente } from '../services/agente'

const visible = ref<boolean>(true)
const { mutation, isSuccess, isPending } = useAccion('postAgente', postAgente)

const cancelar = () => {
  visible.value = false
}

const guardar = (agente: IAgente) => {
  mutation.mutate(agente)
}

watch(isSuccess, (payload) => {
  if (payload) visible.value = false
})
</script>

<template>
  <v-dialog
    v-model:visible="visible"
    :style="{ width: '40%' }"
    v-on:after-hide="router.back()"
    header="Crear agente capacitador"
    :modal="true"
  >
    <FormularioAgente :cancelar="cancelar" :guardar="guardar" :pendiente="isPending" />
  </v-dialog>
</template>

<style scoped></style>
