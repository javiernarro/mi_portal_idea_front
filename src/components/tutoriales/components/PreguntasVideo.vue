<script setup lang="ts">
// Banco de preguntas de un video (Javier, 22-dic-2026): de 2 a 5 opciones y exactamente una correcta.
// El minuto de la respuesta se le muestra a quien falla la pregunta, sin decirle cuál era la correcta.
import { computed, ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import type { AxiosError } from 'axios'
import { mensajeError, mensajeOk, pregunta } from '@/helper/mensajes'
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
const form = ref<Form>(vacio())
const editando = ref(false)
const guardando = ref(false)

const aMinuto = (s: number | null) => (s === null ? '' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`)
const aSegundos = (t: string) => {
  const m = /^\s*(\d{1,3}):([0-5]\d)\s*$/.exec(t)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

const nueva = () => {
  form.value = vacio()
  editando.value = true
}
const editar = (p: PreguntaGestion) => {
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
  pregunta('¿Eliminar esta pregunta?', 'Si ya se usó en evaluaciones, solo se desactiva para conservar el reporte.').then(async () => {
    await deletePregunta(p.id)
    await refetch()
  })
</script>

<template>
  <div v-if="editando" class="flex flex-col gap-4">
    <div class="flex flex-col gap-1">
      <label for="tp-texto" class="text-sm! font-medium">Pregunta</label>
      <v-textarea id="tp-texto" v-model="form.texto" rows="2" maxlength="300" autoResize />
    </div>
    <div class="flex flex-col gap-2">
      <span class="text-sm! font-medium">Opciones (marca la correcta)</span>
      <div v-for="(o, i) in form.opciones" :key="i" class="flex items-center gap-2">
        <input type="radio" name="correcta" :checked="o.correcta" class="accent-[#283d98]" :aria-label="`Opción ${i + 1} es la correcta`" @change="marcarCorrecta(i)" />
        <v-inputtext v-model="o.texto" maxlength="200" class="flex-1" :placeholder="`Opción ${i + 1}`" />
        <v-button v-if="form.opciones.length > 2" icon="pi pi-times" text rounded size="small" severity="secondary" aria-label="Quitar opción" @click="quitarOpcion(i)" />
      </div>
      <v-button v-if="form.opciones.length < 5" label="Agregar opción" icon="pi pi-plus" text size="small" class="self-start" @click="agregarOpcion" />
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
      <div class="flex flex-col gap-1">
        <label for="tp-minuto" class="text-sm! font-medium">Minuto donde se explica (opcional)</label>
        <v-inputtext id="tp-minuto" v-model="form.minuto" placeholder="1:25" maxlength="6" />
      </div>
      <div class="flex items-center gap-2 pb-2">
        <v-toggleswitch inputId="tp-activo" v-model="form.activo" />
        <label for="tp-activo" class="text-sm!">Activa</label>
      </div>
    </div>
    <small v-if="errorForm" class="text-red-600 dark:text-red-400">{{ errorForm }}</small>
    <div class="flex justify-end gap-2">
      <v-button label="Cancelar" severity="secondary" text @click="editando = false" />
      <v-button label="Guardar" icon="pi pi-check" :disabled="!!errorForm" :loading="guardando" @click="guardar" />
    </div>
  </div>

  <div v-else class="flex flex-col gap-3">
    <div class="flex justify-end">
      <v-button icon="pi pi-plus" label="Nueva pregunta" size="small" @click="nueva" />
    </div>
    <div v-if="isLoading" class="flex flex-col gap-2"><v-skeleton height="3rem" v-for="i in 3" :key="i" /></div>
    <p v-else-if="!data?.length" class="text-sm! text-neutral-500 dark:text-zinc-400 m-0">Este video todavía no tiene preguntas.</p>
    <ul v-else class="list-none p-0 m-0 divide-y divide-neutral-200 dark:divide-zinc-700">
      <li v-for="p in data" :key="p.id" class="py-3 flex gap-3 items-start">
        <div class="flex-1">
          <div class="font-medium" :class="{ 'opacity-50': !p.activo }">{{ p.texto }}</div>
          <ul class="m-0 mt-1 text-sm!">
            <li v-for="(o, i) in p.opciones" :key="i" :class="o.correcta ? 'text-green-700 dark:text-green-400 font-medium' : ''">
              {{ o.texto }}<span v-if="o.correcta"> (correcta)</span>
            </li>
          </ul>
          <div class="text-xs! text-neutral-500 dark:text-zinc-400">
            <span v-if="p.segundoRespuesta !== null">Se explica en {{ aMinuto(p.segundoRespuesta) }}</span>
            <span v-if="!p.activo"> · inactiva</span>
          </div>
        </div>
        <v-button icon="pi pi-pencil" text rounded size="small" aria-label="Editar" @click="editar(p)" />
        <v-button icon="pi pi-trash" text rounded size="small" severity="danger" aria-label="Eliminar" @click="eliminar(p)" />
      </li>
    </ul>
  </div>
</template>
