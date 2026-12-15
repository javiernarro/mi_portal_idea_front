<script setup lang="ts">
// Documentos del agente capacitador de una capacitación (Javier, 15-dic-2026)
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import NavBar from '@/layout/NavBar.vue'
import EsqueletoFormulario from '@/components/esqueletos/EsqueletoFormulario.vue'
import useDocumentosAgente from '@/components/agente/composables/useDocumentosAgente'
import CargaDocumentosAgente from '@/components/agente/components/CargaDocumentosAgente.vue'
import TablaDocumentosAgente from '@/components/agente/components/TablaDocumentosAgente.vue'

const route = useRoute()
const claseId = computed(() => Number(route.params.id))
const { data, isLoading, isError } = useDocumentosAgente(claseId.value)
</script>

<template>
  <NavBar titulo="Documentos del agente capacitador" />

  <v-card>
    <template #title>
      <div v-if="data" class="grid gap-1">
        <span>{{ data.clase.curso }} (#{{ data.clase.id }})</span>
        <small class="font-normal">
          {{ data.clase.agente }} · {{ data.clase.fechaInicio }} a {{ data.clase.fechaFinalizacion }} ·
          Representantes: {{ data.clase.representanteEmpresa ?? '—' }} / {{ data.clase.representanteEmpleados ?? '—' }}
        </small>
      </div>
    </template>
    <template #content>
      <EsqueletoFormulario v-if="isLoading" />
      <div v-else-if="isError || !data">No se encontró la capacitación o no la imparte un agente capacitador.</div>
      <div v-else class="grid grid-cols-1 gap-4">
        <CargaDocumentosAgente v-if="data.clase.finalizada" :claseId="claseId" />
        <div v-else>Las DC-3 y diplomas se cargan cuando la capacitación ya terminó.</div>
        <TablaDocumentosAgente :datos="data" />
      </div>
    </template>
  </v-card>
</template>

<style scoped></style>
