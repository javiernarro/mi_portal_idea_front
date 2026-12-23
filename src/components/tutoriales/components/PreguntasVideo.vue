<script setup lang="ts">
import EstadoPunto from '@/components/comunes/EstadoPunto.vue'
// Banco de preguntas de un video (Javier, 22-dic-2026): de 2 a 5 opciones y exactamente una correcta.
// El minuto de la respuesta se le muestra a quien falla la pregunta, sin decirle cuál era la correcta.
import { computed, ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import type { AxiosError } from 'axios'
import { mensajeError, mensajeOk, pregunta } from '@/helper/mensajes'
import useDatos from '@/composables/useDatos'
import RadioButton from 'primevue/radiobutton'
import { deletePregunta, getPreguntas, postPregunta, putPregunta, type PreguntaGestion } from '../services/tutoriales'

const props = defineProps<{ videoId: number }>()
const { data, isLoading, refetch } = useQuery({ queryKey: ['preguntasTutorial', props.videoId], queryFn: () => getPreguntas(props.videoId) })

interface Form {
  id: number | null
  texto: string
  minuto: string
  activo: boolean
  opciones: { texto: string; correcta: boolean }[]
}
const vacio = (): Form => ({
  id: null,
  texto: '',
  minuto: '',
  activo: true,
  opciones: [
    { texto: '', correcta: true },
    { texto: '', correcta: false },
    { texto: '', correcta: false },
  ],
})
const { activo: opcionesActivo } = useDatos()
const form = ref<Form>(vacio())
const editando = ref(false)
const guardando = ref(false)
const intento = ref(false)

const aMinuto = (s: number | null) => (s === null ? '' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`)
const aSegundos = (t: string) => {
  const m = /^\s*(\d{1,3}):([0-5]\d)\s*$/.exec(t)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

const nueva = () => {
  intento.value = false
  form.value = vacio()
  editando.value = true
}
const editar = (p: PreguntaGestion) => {
  intento.value = false
  form.value = { id: p.id, texto: p.texto, minuto: aMinuto(p.segundoRespuesta), activo: p.activo, opciones: p.opciones.map((o) => ({ ...o })) }
  editando.value = true
}
const marcarCorrecta = (i: number) => form.value.opciones.forEach((o, j) => (o.correcta = i === j))
const agregarOpcion = () => form.value.opciones.length < 5 && form.value.opciones.push({ texto: '', correcta: false })
const quitarOpcion = (i: number) => {
  const eraCorrecta = form.value.opciones[i]?.correcta
  form.value.opciones.splice(i, 1)
  if (eraCorrecta && form.value.opciones[0]) form.value.opciones[0].correcta = true
}

const errorForm = computed(() => {
  const f = form.value
  const llenas = f.opciones.filter((o) => o.texto.trim())
  if (!f.texto.trim()) return 'Escribe la pregunta.'
  if (llenas.length < 2) return 'Escribe al menos 2 opciones.'
  if (llenas.filter((o) => o.correcta).length !== 1) return 'Marca una opción correcta (que tenga texto).'
  if (f.minuto.trim() && aSegundos(f.minuto) === null) return 'El minuto va como m:ss, por ejemplo 1:25.'
  return ''
})

const guardar = async () => {
  intento.value = true
  if (errorForm.value) return
  guardando.value = true
  const f = form.value
  const datos = {
    texto: f.texto.trim(),
    segundoRespuesta: f.minuto.trim() ? aSegundos(f.minuto) : null,
    activo: f.activo,
    opciones: f.opciones.filter((o) => o.texto.trim()).map((o) => ({ texto: o.texto.trim(), correcta: o.correcta })),
  }
  try {
    if (f.id) await putPregunta(f.id, datos)
    else await postPregunta(props.videoId, datos)
    mensajeOk('Pregunta guardada')
    editando.value = false
    await refetch()
  } catch (e) {
    const d = (e as AxiosError).response?.data as { errors?: { message: string }[] } | undefined
    mensajeError(d?.errors?.[0]?.message || 'No se pudo guardar la pregunta.')
  } finally {
    guardando.value = false
  }
}

const eliminar = (p: PreguntaGestion) =>
  pregunta('¿Estás seguro?', 'Si la pregunta ya se usó en evaluaciones, solo se desactiva para conservar el reporte.').then(async () => {
    await deletePregunta(p.id)
    await refetch()
  })
</script>

<template>
  <form v-if="editando" class="grid grid-cols-1 gap-3" @submit.prevent="guardar">
    <div>
      <label for="tp-texto">Pregunta</label>
      <v-textarea id="tp-texto" fluid v-model="form.texto" rows="2" maxlength="300" autoResize />
    </div>
    <div>
      <label>Opciones (marca la correcta)</label>
      <div class="grid grid-cols-1 gap-2">
        <div v-for="(o, i) in form.opciones" :key="i" class="flex items-center gap-3">
          <RadioButton :modelValue="o.correcta" :value="true" :inputId="`tp-op-${i}`" name="correcta" v-tooltip.top="'Correcta'" @update:modelValue="marcarCorrecta(i)" />
          <v-inputtext fluid v-model="o.texto" maxlength="200" :placeholder="`Opción ${i + 1}`" />
          <v-button
            v-if="form.opciones.length > 2"
            icon="pi pi-trash"
            severity="danger"
            size="small"
            v-tooltip.top="'Quitar opción'"
            @click="quitarOpcion(i)"
          />
        </div>
      </div>
      <v-button
        v-if="form.opciones.length < 5"
        icon="pi pi-plus"
        label="Agregar opción"
        size="small"
        text
        class="mt-2"
        @click="agregarOpcion"
      />
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div>
        <label for="tp-minuto">Minuto donde se explica</label>
        <v-inputtext id="tp-minuto" fluid v-model="form.minuto" placeholder="1:25" maxlength="6" />
      </div>
      <div>
        <label for="tp-activo">Estatus</label>
        <v-select inputId="tp-activo" fluid v-model="form.activo" :options="opcionesActivo" optionLabel="item" optionValue="value" />
      </div>
    </div>
    <span v-if="intento && errorForm" class="text-red-500">{{ errorForm }}</span>
    <div class="flex justify-end gap-3">
      <v-button icon="pi pi-times" label="Cancelar" severity="danger" size="small" text @click="editando = false" />
      <v-button icon="pi pi-save" label="Guardar" size="small" type="submit" :loading="guardando" />
    </div>
  </form>

  <v-datatable
    v-else
    :value="data ?? []"
    showGridlines
    size="small"
    class="p-datatable-sm"
    responsiveLayout="scroll"
    :loading="isLoading"
    dataKey="id"
  >
    <template #header>
      <div class="flex justify-end">
        <v-button icon="pi pi-plus" label="Crear pregunta" size="small" @click="nueva" />
      </div>
    </template>
    <template #empty> No se encontraron datos. </template>
    <template #loading>
      <div class="flex flex-col items-center justify-center">
        <v-progressspinner />
      </div>
    </template>

    <v-column field="texto" header="Pregunta" />
    <v-column header="Opciones">
      <template #body="{ data: p }: { data: PreguntaGestion }">
        <ul class="m-0 pl-4">
          <li v-for="(o, i) in p.opciones" :key="i" :class="{ 'font-semibold text-green-600': o.correcta }">
            {{ o.texto }}<span v-if="o.correcta"> (correcta)</span>
          </li>
        </ul>
      </template>
    </v-column>
    <v-column header="Minuto">
      <template #body="{ data: p }: { data: PreguntaGestion }">{{ aMinuto(p.segundoRespuesta) }}</template>
    </v-column>
    <v-column header="Estatus">
      <template #body="{ data: p }: { data: PreguntaGestion }">
        <EstadoPunto :valor="p.activo" si="Activo" no="Desactivado" />
      </template>
    </v-column>
    <v-column header="Acciones">
      <template #body="{ data: p }: { data: PreguntaGestion }">
        <div class="flex gap-2 justify-center">
          <v-button icon="pi pi-pencil" severity="warn" size="small" v-tooltip.top="'Modificar pregunta'" @click="editar(p)" />
          <v-button icon="pi pi-trash" severity="danger" size="small" v-tooltip.top="'Eliminar pregunta'" @click="eliminar(p)" />
        </div>
      </template>
    </v-column>
  </v-datatable>
</template>

<style scoped></style>
