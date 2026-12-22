<script setup lang="ts">
// Evaluación de tutoriales: máximo 5 preguntas, se aprueba solo con 100 (Javier, 16-dic-2026).
// El servidor elige las preguntas y califica; aquí nunca se sabe cuál es la correcta.
import { computed, ref } from 'vue'
import type { AxiosError } from 'axios'
import { mensajeError } from '@/helper/mensajes'
import {
  postIniciarEvaluacion,
  postRespuestas,
  type Evaluacion,
  type ResultadoEvaluacion,
} from '../services/tutoriales'

const props = defineProps<{ tipo: 'INDUCCION' | 'NOVEDAD'; videoId?: number; titulo: string }>()
const emit = defineEmits<{ (e: 'terminada', r: ResultadoEvaluacion): void }>()

const evaluacion = ref<Evaluacion | null>(null)
const respuestas = ref<Record<number, number>>({})
const resultado = ref<ResultadoEvaluacion | null>(null)
const cargando = ref(false)

const textoError = (e: unknown, def: string) => {
  const d = (e as AxiosError).response?.data as { errors?: { message: string }[]; mensaje?: string } | undefined
  return d?.errors?.[0]?.message || d?.mensaje || def
}

const iniciar = async () => {
  cargando.value = true
  try {
    evaluacion.value = await postIniciarEvaluacion(props.tipo, props.videoId)
    respuestas.value = {}
    resultado.value = null
  } catch (e) {
    mensajeError(textoError(e, 'No se pudo abrir la evaluación.'))
  } finally {
    cargando.value = false
  }
}

const completas = computed(() => !!evaluacion.value && evaluacion.value.preguntas.every((p) => respuestas.value[p.id]))

const enviar = async () => {
  if (!evaluacion.value || !completas.value) return
  cargando.value = true
  try {
    resultado.value = await postRespuestas(
      evaluacion.value.evaluacionId,
      evaluacion.value.preguntas.map((p) => ({ preguntaId: p.id, opcionId: respuestas.value[p.id]! })),
    )
    evaluacion.value = null
    emit('terminada', resultado.value)
  } catch (e) {
    mensajeError(textoError(e, 'No se pudo calificar la evaluación.'))
  } finally {
    cargando.value = false
  }
}

const minuto = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="!evaluacion && !resultado" class="flex flex-col gap-3 items-start">
      <p class="m-0 text-sm! text-neutral-600 dark:text-zinc-300">
        {{ titulo }}: responde hasta 5 preguntas. Para aprobar necesitas contestar todas bien (100).
      </p>
      <v-button label="Comenzar evaluación" icon="pi pi-check-square" :loading="cargando" @click="iniciar" />
    </div>

    <form v-else-if="evaluacion" class="flex flex-col gap-5" @submit.prevent="enviar">
      <fieldset
        v-for="(p, i) in evaluacion.preguntas"
        :key="p.id"
        class="border border-neutral-200 dark:border-zinc-700 rounded-lg p-4 m-0"
      >
        <legend class="px-1 text-sm! font-semibold text-[#283d98] dark:text-[#8ea0f0]">Pregunta {{ i + 1 }} de {{ evaluacion.preguntas.length }}</legend>
        <p class="m-0 mb-3">{{ p.texto }}</p>
        <div class="flex flex-col gap-2">
          <label v-for="o in p.opciones" :key="o.id" class="flex items-center gap-2 cursor-pointer">
            <input v-model="respuestas[p.id]" type="radio" :name="`p${p.id}`" :value="o.id" class="accent-[#283d98]" />
            <span>{{ o.texto }}</span>
          </label>
        </div>
      </fieldset>
      <div class="flex justify-end">
        <v-button type="submit" label="Enviar respuestas" icon="pi pi-send" :disabled="!completas" :loading="cargando" />
      </div>
    </form>

    <div v-else-if="resultado" class="flex flex-col gap-3">
      <div
        class="rounded-lg p-4"
        :class="resultado.aprobada ? 'bg-green-50 dark:bg-green-950/40' : 'bg-amber-50 dark:bg-amber-950/40'"
      >
        <div class="text-lg! font-semibold">
          {{ resultado.aprobada ? '¡Aprobaste!' : 'Todavía no apruebas' }} · {{ resultado.calificacion }}
        </div>
        <div class="text-sm!">{{ resultado.aciertos }} de {{ resultado.total }} respuestas correctas.</div>
      </div>
      <div v-if="!resultado.aprobada && resultado.repetir.length" class="text-sm!">
        <p class="m-0 mb-2">Vuelve a ver estos videos completos y presenta de nuevo la evaluación:</p>
        <ul class="m-0">
          <li v-for="r in resultado.repetir" :key="r.id">
            {{ r.titulo }}<span v-if="r.segundos.length"> (la respuesta se explica en {{ r.segundos.map(minuto).join(', ') }})</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
