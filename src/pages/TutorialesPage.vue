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

  <div class="px-3 pb-6 flex flex-col gap-4">
    <div
      v-if="bloqueado"
      class="rounded-lg border-l-4 border-[#283d98] bg-[#283d98]/5 dark:bg-[#8ea0f0]/10 dark:border-[#8ea0f0] p-4"
      role="status"
    >
      <div class="font-semibold text-[#283d98] dark:text-[#8ea0f0]">Bienvenido a Mi Portal IDEA</div>
      <p class="m-0 text-sm!">
        Antes de usar el portal mira los videos de tu perfil y aprueba la evaluación. Si sales, al volver continúas
        donde te quedaste.
      </p>
    </div>
    <div
      v-else-if="data?.induccionAprobada && !data?.estado.novedadesPendientes.length && data?.estado.vigentes"
      class="flex items-center justify-between gap-3 rounded-lg bg-green-50 dark:bg-green-950/40 p-4"
    >
      <span class="text-sm!">Ya completaste tu inducción. Los videos quedan aquí por si tienes dudas.</span>
      <v-button label="Ir a Inicio" icon="pi pi-home" size="small" @click="irAInicio" />
    </div>

    <div v-if="isLoading" class="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
      <v-skeleton height="20rem" />
      <v-skeleton height="24rem" />
    </div>

    <p v-else-if="!data?.videos.length" class="text-neutral-500 dark:text-zinc-400 m-0 py-6">
      Por ahora no hay tutoriales para tu perfil.
    </p>

    <div v-else class="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4 items-start">
      <!-- Lista de videos -->
      <aside class="flex flex-col gap-4">
        <section v-if="induccion.length" class="flex flex-col gap-2">
          <div class="flex items-center justify-between">
            <h2 class="m-0 text-base! font-semibold">Inducción</h2>
            <span class="text-xs! text-neutral-500 dark:text-zinc-400">{{ vistos }} de {{ induccion.length }} vistos</span>
          </div>
          <div class="h-1.5 rounded bg-neutral-200 dark:bg-zinc-700 overflow-hidden">
            <div class="h-full bg-[#283d98] dark:bg-[#8ea0f0] transition-all duration-300" :style="{ width: `${(vistos * 100) / induccion.length}%` }"></div>
          </div>
          <button
            v-for="(v, i) in induccion"
            :key="v.id"
            type="button"
            class="flex items-center gap-3 text-left px-3 py-2 rounded-md cursor-pointer transition-colors"
            :class="v.id === elegidoId ? 'bg-[#283d98] text-white' : 'hover:bg-neutral-100 dark:hover:bg-zinc-800'"
            @click="elegidoId = v.id"
          >
            <i :class="v.completado ? 'pi pi-check-circle' : 'pi pi-play-circle'" aria-hidden="true"></i>
            <span class="flex-1">
              <span class="block text-sm!">{{ i + 1 }}. {{ v.titulo }}</span>
              <span class="block text-xs! opacity-75">{{ duracion(v.duracionSeg) }}{{ v.completado ? ' · visto' : '' }}</span>
            </span>
          </button>
        </section>

        <section v-if="novedades.length" class="flex flex-col gap-2">
          <h2 class="m-0 text-base! font-semibold">Novedades</h2>
          <button
            v-for="v in novedades"
            :key="v.id"
            type="button"
            class="flex items-center gap-3 text-left px-3 py-2 rounded-md cursor-pointer transition-colors"
            :class="v.id === elegidoId ? 'bg-[#283d98] text-white' : 'hover:bg-neutral-100 dark:hover:bg-zinc-800'"
            @click="elegidoId = v.id"
          >
            <i :class="v.novedadAprobada || (v.completado && !v.pendiente) ? 'pi pi-check-circle' : 'pi pi-megaphone'" aria-hidden="true"></i>
            <span class="flex-1">
              <span class="block text-sm!">{{ v.titulo }}</span>
              <span class="block text-xs! opacity-75">
                {{ duracion(v.duracionSeg) }}{{ v.pendiente ? ' · obligatoria' : '' }}
              </span>
            </span>
          </button>
        </section>
      </aside>

      <!-- Video elegido -->
      <section v-if="elegido" class="flex flex-col gap-4 min-w-0">
        <div>
          <h2 class="m-0 text-lg! font-semibold text-[#283d98] dark:text-[#8ea0f0]">{{ elegido.titulo }}</h2>
          <p v-if="elegido.descripcion" class="m-0 text-sm! text-neutral-600 dark:text-zinc-300">{{ elegido.descripcion }}</p>
        </div>
        <ReproductorTutorial :key="elegido.id" :video="elegido" @completado="alCompletar" />

        <!-- ¿Te sirvió? -->
        <div v-if="elegido.completado && !opinado[elegido.id]" class="flex flex-col gap-2 rounded-lg border border-neutral-200 dark:border-zinc-700 p-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-sm!">¿Te sirvió este video?</span>
            <v-button label="Sí" icon="pi pi-thumbs-up" size="small" outlined :disabled="enviandoOpinion" @click="opinar(true)" />
            <v-button label="No" icon="pi pi-thumbs-down" size="small" outlined severity="secondary" :disabled="enviandoOpinion" @click="opinar(false)" />
          </div>
          <div class="flex flex-col gap-1">
            <label :for="`duda-${elegido.id}`" class="text-sm!">¿Tienes otra duda? Escríbela aquí (opcional)</label>
            <v-textarea :id="`duda-${elegido.id}`" v-model="duda" rows="2" maxlength="500" autoResize />
            <div class="flex justify-end">
              <v-button label="Enviar duda" icon="pi pi-send" size="small" text :disabled="!duda.trim() || enviandoOpinion" @click="opinar(null)" />
            </div>
          </div>
        </div>

        <!-- Evaluación de la novedad elegida -->
        <div v-if="novedadPorEvaluar" class="rounded-lg border border-neutral-200 dark:border-zinc-700 p-4">
          <h3 class="m-0 mb-3 text-base! font-semibold">Preguntas de la novedad</h3>
          <EvaluacionTutorial :key="`n${elegido.id}`" tipo="NOVEDAD" :video-id="elegido.id" :titulo="elegido.titulo" @terminada="alTerminarEvaluacion" />
        </div>
      </section>
    </div>

    <!-- Evaluación de la inducción (cuando ya vio todos los videos) -->
    <section v-if="evaluacionInduccion" class="rounded-lg border border-neutral-200 dark:border-zinc-700 p-4">
      <h2 class="m-0 mb-3 text-lg! font-semibold text-[#283d98] dark:text-[#8ea0f0]">Evaluación de tu inducción</h2>
      <EvaluacionTutorial tipo="INDUCCION" titulo="Ya viste todos los videos" @terminada="alTerminarEvaluacion" />
    </section>
  </div>
</template>
