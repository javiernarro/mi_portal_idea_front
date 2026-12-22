<script setup lang="ts">
// Mis tutoriales (Javier, 22-dic-2026): inducción obligatoria del perfil, novedades y evaluación.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import NavBar from '@/layout/NavBar.vue'
import { refrescarSesion } from '@/helper/sesionLocal'
import { mensajeError, mensajeOk } from '@/helper/mensajes'
import ReproductorTutorial from '@/components/tutoriales/components/ReproductorTutorial.vue'
import EvaluacionTutorial from '@/components/tutoriales/components/EvaluacionTutorial.vue'
import { getMisTutoriales, postOpinion, type MiVideo, type ResultadoEvaluacion } from '@/components/tutoriales/services/tutoriales'

const route = useRoute()
const router = useRouter()
const queryClient = useQueryClient()
const { data, isLoading, refetch } = useQuery({ queryKey: ['misTutoriales'], queryFn: getMisTutoriales })

const induccion = computed(() => (data.value?.videos ?? []).filter((v) => !v.esNovedad))
const novedades = computed(() => (data.value?.videos ?? []).filter((v) => v.esNovedad))
const elegidoId = ref<number | null>(null)
const elegido = computed<MiVideo | null>(() => data.value?.videos.find((v) => v.id === elegidoId.value) ?? null)

// Al abrir: el video pedido (?video=), o el primero pendiente, o el primero
watch(
  data,
  (d) => {
    if (!d || elegidoId.value) return
    const pedido = Number(route.query.video)
    elegidoId.value =
      d.videos.find((v) => v.id === pedido)?.id ?? d.videos.find((v) => v.pendiente)?.id ?? d.videos[0]?.id ?? null
  },
  { immediate: true },
)

const bloqueado = computed(() => !!data.value?.estado.bloqueado)
const vistos = computed(() => induccion.value.filter((v) => v.completado).length)
const evaluacionInduccion = computed(() => !!data.value?.estado.evaluacionInduccionPendiente)
const novedadPorEvaluar = computed(
  () => !!elegido.value?.esNovedad && elegido.value.completado && !elegido.value.novedadAprobada && data.value?.estado.novedadesPendientes.includes(elegido.value.id),
)

const alCompletar = () => void refetch()

const alTerminarEvaluacion = async (r: ResultadoEvaluacion) => {
  await refrescarSesion()
  await refetch()
  queryClient.invalidateQueries()
  if (r.aprobada) mensajeOk('Evaluación aprobada')
  else if (r.repetir[0]) elegidoId.value = r.repetir[0].id
}

// ---------- ¿Te sirvió? / Tengo otra duda ----------
const duda = ref('')
const enviandoOpinion = ref(false)
const opinado = ref<Record<number, boolean>>({})
const opinar = async (util: boolean | null) => {
  if (!elegido.value) return
  enviandoOpinion.value = true
  try {
    await postOpinion(elegido.value.id, util, duda.value.trim() || null)
    opinado.value[elegido.value.id] = true
    duda.value = ''
    mensajeOk('¡Gracias! Tu comentario llegó al Administrador')
  } catch {
    mensajeError('No se pudo enviar tu comentario.')
  } finally {
    enviandoOpinion.value = false
  }
}

const duracion = (s: number) => (s >= 60 ? `${Math.round(s / 60)} min` : `${s} s`)
const irAInicio = () => router.push('/home')
</script>

<template>
  <NavBar titulo="Tutoriales" />

  <v-card v-if="bloqueado || (data?.induccionAprobada && !data?.estado.novedadesPendientes.length && data?.estado.vigentes)" class="mb-3">
    <template #title></template>
    <template #content>
      <div v-if="bloqueado" role="status">
        <strong>Bienvenido a Mi Portal IDEA.</strong>
        Antes de usar el portal mira los videos de tu perfil y aprueba la evaluación. Si sales, al volver continúas donde te
        quedaste.
      </div>
      <div v-else class="flex flex-wrap items-center justify-between gap-3">
        <span>Ya completaste tu inducción. Los videos quedan aquí por si tienes dudas.</span>
        <v-button icon="pi pi-home" label="Ir a Inicio" size="small" @click="irAInicio" />
      </div>
    </template>
  </v-card>

  <v-card>
    <template #title></template>
    <template #content>
      <div v-if="isLoading" class="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
        <v-skeleton height="20rem" />
        <v-skeleton height="24rem" />
      </div>

      <p v-else-if="!data?.videos.length" class="m-0">No se encontraron tutoriales para tu perfil.</p>

      <div v-else class="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-5 items-start">
        <!-- Lista de videos -->
        <div class="grid grid-cols-1 gap-5">
          <v-fieldset v-if="induccion.length" :legend="`Inducción · ${vistos} de ${induccion.length} vistos`">
            <div class="h-1.5 rounded bg-neutral-200 dark:bg-zinc-700 overflow-hidden mb-3">
              <div
                class="h-full bg-[#283d98] dark:bg-[#8ea0f0] transition-all duration-300"
                :style="{ width: `${(vistos * 100) / induccion.length}%` }"
              ></div>
            </div>
            <div class="grid grid-cols-1 gap-1">
              <button
                v-for="(v, i) in induccion"
                :key="v.id"
                type="button"
                class="flex items-center gap-3 text-left px-3 py-2 rounded-md cursor-pointer transition-colors duration-200"
                :class="
                  v.id === elegidoId
                    ? 'bg-[#283d98] text-white dark:bg-[#8ea0f0] dark:text-zinc-900'
                    : 'hover:bg-neutral-100 dark:hover:bg-zinc-700'
                "
                @click="elegidoId = v.id"
              >
                <i :class="v.completado ? 'pi pi-check-circle' : 'pi pi-play-circle'" aria-hidden="true"></i>
                <span class="flex-1">
                  <span class="block">{{ i + 1 }}. {{ v.titulo }}</span>
                  <small class="block opacity-75">{{ duracion(v.duracionSeg) }}{{ v.completado ? ' · Visto' : '' }}</small>
                </span>
              </button>
            </div>
          </v-fieldset>

          <v-fieldset v-if="novedades.length" legend="Novedades">
            <div class="grid grid-cols-1 gap-1">
              <button
                v-for="v in novedades"
                :key="v.id"
                type="button"
                class="flex items-center gap-3 text-left px-3 py-2 rounded-md cursor-pointer transition-colors duration-200"
                :class="
                  v.id === elegidoId
                    ? 'bg-[#283d98] text-white dark:bg-[#8ea0f0] dark:text-zinc-900'
                    : 'hover:bg-neutral-100 dark:hover:bg-zinc-700'
                "
                @click="elegidoId = v.id"
              >
                <i
                  :class="v.novedadAprobada || (v.completado && !v.pendiente) ? 'pi pi-check-circle' : 'pi pi-megaphone'"
                  aria-hidden="true"
                ></i>
                <span class="flex-1">
                  <span class="block">{{ v.titulo }}</span>
                  <small class="block opacity-75">{{ duracion(v.duracionSeg) }}{{ v.pendiente ? ' · Obligatoria' : '' }}</small>
                </span>
              </button>
            </div>
          </v-fieldset>
        </div>

        <!-- Video elegido -->
        <div v-if="elegido" class="grid grid-cols-1 gap-4 min-w-0">
          <v-fieldset :legend="elegido.titulo">
            <p v-if="elegido.descripcion" class="mt-0">{{ elegido.descripcion }}</p>
            <ReproductorTutorial :key="elegido.id" :video="elegido" @completado="alCompletar" />
          </v-fieldset>

          <!-- ¿Te sirvió? -->
          <v-fieldset v-if="elegido.completado && !opinado[elegido.id]" legend="¿Te sirvió este video?">
            <div class="grid grid-cols-1 gap-3">
              <div class="flex gap-3">
                <v-button icon="pi pi-thumbs-up" label="Si" size="small" severity="success" :disabled="enviandoOpinion" @click="opinar(true)" />
                <v-button icon="pi pi-thumbs-down" label="No" size="small" severity="danger" :disabled="enviandoOpinion" @click="opinar(false)" />
              </div>
              <div>
                <label :for="`duda-${elegido.id}`">¿Tienes otra duda? Escríbela aquí</label>
                <v-textarea :id="`duda-${elegido.id}`" fluid v-model="duda" rows="2" maxlength="500" autoResize />
              </div>
              <div class="flex justify-end">
                <v-button
                  icon="pi pi-send"
                  label="Enviar duda"
                  size="small"
                  :disabled="!duda.trim() || enviandoOpinion"
                  @click="opinar(null)"
                />
              </div>
            </div>
          </v-fieldset>

          <!-- Evaluación de la novedad elegida -->
          <v-fieldset v-if="novedadPorEvaluar" legend="Preguntas de la novedad">
            <EvaluacionTutorial
              :key="`n${elegido.id}`"
              tipo="NOVEDAD"
              :video-id="elegido.id"
              :titulo="elegido.titulo"
              @terminada="alTerminarEvaluacion"
            />
          </v-fieldset>
        </div>
      </div>

      <!-- Evaluación de la inducción (cuando ya vio todos los videos) -->
      <v-fieldset v-if="evaluacionInduccion" legend="Evaluación de tu inducción" class="mt-5">
        <EvaluacionTutorial tipo="INDUCCION" titulo="Ya viste todos los videos" @terminada="alTerminarEvaluacion" />
      </v-fieldset>
    </template>
  </v-card>
</template>

<style scoped></style>
