<script setup lang="ts">
// Evaluación de tutoriales: máximo 5 preguntas, se aprueba solo con 100 (Javier, 16-dic-2026).
// El servidor elige las preguntas y califica; aquí nunca se sabe cuál es la correcta.
import RadioButton from 'primevue/radiobutton'
import { computed, onMounted, ref } from 'vue'
import type { AxiosError } from 'axios'
import { mensajeError } from '@/helper/mensajes'
import {
  postIniciarEvaluacion,
  postRespuestas,
  type Evaluacion,
  type ResultadoEvaluacion,
} from '../services/tutoriales'

// autoIniciar (Javier, 27-dic-2026): se abre desde el renglón "Evaluación" de la columna lateral.
const props = defineProps<{
  tipo: 'INDUCCION' | 'NOVEDAD'
  videoId?: number
  titulo: string
  autoIniciar?: boolean
}>()
const emit = defineEmits<{
  (e: 'terminada', r: ResultadoEvaluacion): void
  (e: 'cerrar', r: ResultadoEvaluacion | null): void
}>()

const evaluacion = ref<Evaluacion | null>(null)
const respuestas = ref<Record<number, number>>({})
const resultado = ref<ResultadoEvaluacion | null>(null)
const cargando = ref(false)

const textoError = (e: unknown, def: string) => {
  const d = (e as AxiosError).response?.data as
    | { errors?: { message: string }[]; mensaje?: string }
    | undefined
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

const completas = computed(
  () => !!evaluacion.value && evaluacion.value.preguntas.every((p) => respuestas.value[p.id]),
)

const enviar = async () => {
  if (!evaluacion.value || !completas.value) return
  cargando.value = true
  try {
    resultado.value = await postRespuestas(
      evaluacion.value.evaluacionId,
      evaluacion.value.preguntas.map((p) => ({
        preguntaId: p.id,
        opcionId: respuestas.value[p.id]!,
      })),
    )
    evaluacion.value = null
    emit('terminada', resultado.value)
  } catch (e) {
    mensajeError(textoError(e, 'No se pudo calificar la evaluación.'))
  } finally {
    cargando.value = false
  }
}

onMounted(() => {
  if (props.autoIniciar) void iniciar()
})

const minuto = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
</script>

<template>
  <div class="grid grid-cols-1 gap-4">
    <div v-if="!evaluacion && !resultado" class="grid grid-cols-1 gap-3 justify-items-start">
      <p class="m-0">
        {{ titulo }}: responde hasta 5 preguntas. Para aprobar necesitas contestar todas bien (100).
      </p>
      <v-button
        icon="pi pi-check-square"
        label="Comenzar evaluación"
        size="small"
        :loading="cargando"
        @click="iniciar"
      />
    </div>

    <form v-else-if="evaluacion" class="grid grid-cols-1 gap-4" @submit.prevent="enviar">
      <v-fieldset
        v-for="(p, i) in evaluacion.preguntas"
        :key="p.id"
        :legend="`Pregunta ${i + 1} de ${evaluacion.preguntas.length}`"
      >
        <p class="mt-0">{{ p.texto }}</p>
        <div class="grid grid-cols-1 gap-2">
          <div v-for="o in p.opciones" :key="o.id" class="flex items-center gap-2">
            <RadioButton
              v-model="respuestas[p.id]"
              :inputId="`p${p.id}o${o.id}`"
              :name="`p${p.id}`"
              :value="o.id"
            />
            <label :for="`p${p.id}o${o.id}`" class="cursor-pointer">{{ o.texto }}</label>
          </div>
        </div>
      </v-fieldset>
      <div class="flex justify-end gap-3">
        <v-button
          icon="pi pi-times"
          label="Cancelar"
          text
          severity="danger"
          size="small"
          :disabled="cargando"
          @click="emit('cerrar', null)"
        />
        <v-button
          type="submit"
          icon="pi pi-send"
          label="Enviar respuestas"
          size="small"
          :disabled="!completas"
          :loading="cargando"
        />
      </div>
    </form>

    <div v-else-if="resultado" class="grid grid-cols-1 gap-3">
      <div class="flex items-center gap-3">
        <v-tag
          :severity="resultado.aprobada ? 'success' : 'danger'"
          :value="
            resultado.aprobada
              ? `Aprobada · ${resultado.calificacion}`
              : `No aprobada · ${resultado.calificacion}`
          "
        />
        <span>{{ resultado.aciertos }} de {{ resultado.total }} respuestas correctas.</span>
      </div>
      <div v-if="!resultado.aprobada && resultado.repetir.length">
        <p class="m-0 mb-2">
          Vuelve a ver estos videos completos y presenta de nuevo la evaluación:
        </p>
        <ul class="m-0">
          <li v-for="r in resultado.repetir" :key="r.id">
            {{ r.titulo
            }}<span v-if="r.segundos.length">
              (la respuesta se explica en {{ r.segundos.map(minuto).join(', ') }})</span
            >
          </li>
        </ul>
      </div>
      <div class="flex justify-end">
        <v-button
          :icon="resultado.aprobada ? 'pi pi-check' : 'pi pi-replay'"
          :label="resultado.aprobada ? 'Aceptar' : 'Volver a ver el video'"
          size="small"
          @click="emit('cerrar', resultado)"
        />
      </div>
    </div>
  </div>
</template>

<style scoped></style>
