<script setup lang="ts">
// "¿Te sirvió?" y dudas de los usuarios sobre cada video (Javier, 16-dic-2026). Se muestran como texto.
import { useQuery } from '@tanstack/vue-query'
import moment from 'moment'
import { getOpiniones, putAtendida, type Opinion } from '../services/tutoriales'

const { data, isLoading, refetch } = useQuery({ queryKey: ['opinionesTutoriales'], queryFn: getOpiniones })
const atender = async (o: Opinion) => {
  await putAtendida(o.id)
  await refetch()
}
</script>

<template>
  <v-datatable :value="data ?? []" :loading="isLoading" size="small" paginator :rows="10" dataKey="id" stripedRows>
    <template #empty>Todavía no hay opiniones ni dudas.</template>
    <v-column header="Fecha"><template #body="{ data: o }">{{ moment(o.fecha).format('DD/MM/YYYY HH:mm') }}</template></v-column>
    <v-column header="Persona"><template #body="{ data: o }">{{ o.nombre }}<div class="text-xs! text-neutral-500 dark:text-zinc-400">{{ o.numero }} · {{ o.perfil }}</div></template></v-column>
    <v-column field="video" header="Video" />
    <v-column header="¿Le sirvió?">
      <template #body="{ data: o }">
        <v-tag v-if="o.util !== null" :value="Number(o.util) ? 'Sí' : 'No'" :severity="Number(o.util) ? 'success' : 'warn'" />
      </template>
    </v-column>
    <v-column header="Duda"><template #body="{ data: o }"><span class="whitespace-pre-line">{{ o.duda }}</span></template></v-column>
    <v-column header="" style="width: 9rem">
      <template #body="{ data: o }">
        <v-tag v-if="Number(o.atendida)" value="Atendida" severity="secondary" />
        <v-button v-else-if="o.duda" label="Atendida" icon="pi pi-check" size="small" text @click="atender(o)" />
      </template>
    </v-column>
  </v-datatable>
</template>
