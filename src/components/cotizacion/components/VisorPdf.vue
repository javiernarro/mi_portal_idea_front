<script setup lang="ts">
// Mismo visor que DC-3 y certificados: pdfmake arma el PDF en el navegador y se muestra en un marco.
import { ref, watch } from 'vue'
import type { TDocumentDefinitions } from 'pdfmake/interfaces'
import { cargarPdfMake } from '@/helper/cargarPdfMake'
import { mensajeError } from '@/helper/mensajes'

const props = defineProps<{
  titulo: string
  archivo: string
  documento: () => Promise<TDocumentDefinitions>
}>()
const visible = defineModel<boolean>('visible', { default: false })
const url = ref<string | null>(null)
let doc: TDocumentDefinitions | null = null

watch(
  visible,
  async (v) => {
    if (!v) {
      url.value = null
      doc = null
      return
    }
    try {
      doc = await props.documento()
      const pdfMake = await cargarPdfMake()
      pdfMake.createPdf(doc).getDataUrl((d) => (url.value = d))
    } catch (e) {
      visible.value = false
      const m = (e as { response?: { data?: { errors?: { message?: string }[] } } })?.response?.data
        ?.errors?.[0]?.message
      mensajeError(m ?? 'No se pudo generar el PDF.')
    }
  },
  { immediate: true },
)

const descargar = async () => {
  if (!doc) return
  const pdfMake = await cargarPdfMake()
  pdfMake.createPdf(doc).download(`${props.archivo}.pdf`)
}
</script>

<template>
  <v-dialog maximizable modal v-model:visible="visible" :style="{ width: '80%' }" :header="titulo">
    <v-skeleton v-if="!url" width="100%" height="70vh" />
    <div v-else class="flex flex-col w-full min-h-[75vh]">
      <iframe :src="url" class="w-full flex-1 border-0" :title="titulo"></iframe>
      <div class="flex justify-end pt-2">
        <v-button
          severity="danger"
          icon="pi pi-download"
          label="Descargar PDF"
          iconPos="right"
          @click="descargar"
        />
      </div>
    </div>
  </v-dialog>
</template>
