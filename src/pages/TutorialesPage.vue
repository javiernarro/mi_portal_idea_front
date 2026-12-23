<script setup lang="ts">
// Mis tutoriales (Javier, 22-dic-2026): inducción obligatoria del perfil, novedades y evaluación.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import NavBar from '@/layout/NavBar.vue'
import TarjetaInicio from '@/components/inicio/components/TarjetaInicio.vue'
import { leerSesion } from '@/helper/sesionLocal'
import { refrescarSesion } from '@/helper/sesionLocal'
import { mensajeError, mensajeOk } from '@/helper/mensajes'
import ReproductorTutorial from '@/components/tutoriales/components/ReproductorTutorial.vue'
import EvaluacionTutorial from '@/components/tutoriales/components/EvaluacionTutorial.vue'
import {
  getMisTutoriales,
  postOpinion,
  type MiVideo,
  type ResultadoEvaluacion,
} from '@/components/tutoriales/services/tutoriales'

const route = useRoute()
const router = useRouter()
const queryClient = useQueryClient()
const { data, isLoading, refetch } = useQuery({
  queryKey: ['misTutoriales'],
  queryFn: getMisTutoriales,
})

const induccion = computed(() => (data.value?.videos ?? []).filter((v) => !v.esNovedad))
const novedades = computed(() => (data.value?.videos ?? []).filter((v) => v.esNovedad))
const elegidoId = ref<number | null>(null)
const elegido = computed<MiVideo | null>(
  () => data.value?.videos.find((v) => v.id === elegidoId.value) ?? null,
)

// Al abrir: el video pedido (?video=), o el primero pendiente, o el primero
watch(
  data,
  (d) => {
    if (!d || elegidoId.value) return
    const pedido = Number(route.query.video)
    elegidoId.value =
      d.videos.find((v) => v.id === pedido)?.id ??
      d.videos.find((v) => v.pendiente)?.id ??
      d.videos[0]?.id ??
      null
  },
  { immediate: true },
)

const bloqueado = computed(() => !!data.value?.estado.bloqueado)
const vistos = computed(() => induccion.value.filter((v) => v.completado).length)
const evaluacionInduccion = computed(() => !!data.value?.estado.evaluacionInduccionPendiente)
const novedadPorEvaluar = computed(
  () =>
    !!elegido.value?.esNovedad &&
    elegido.value.completado &&
    !elegido.value.novedadAprobada &&
    data.value?.estado.novedadesPendientes.includes(elegido.value.id),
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

// Avance por video (Refero 6.4.1). Lo que se ve en esta pantalla se suma sin esperar a recargar.
const avanceLocal = ref<Record<number, number>>({})
const alAvanzar = (id: number, maxVisto: number) => (avanceLocal.value[id] = maxVisto)
const minSeg = (s: number) => {
  const t = Math.max(0, Math.floor(s))
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}
const avance = (v: MiVideo) => {
  if (v.completado) return 100
  const visto = Math.max(v.maxVistoSeg || 0, avanceLocal.value[v.id] ?? 0)
  return v.duracionSeg ? Math.min(99, Math.floor((visto * 100) / v.duracionSeg)) : 0
}
const subtitulo = (v: MiVideo) => {
  const tipo = v.esNovedad ? (v.pendiente ? 'Novedad obligatoria' : 'Novedad') : 'Inducción'
  const partes = [tipo, minSeg(v.duracionSeg)]
  if (!v.completado && (v.posicionSeg || 0) > 0) partes.push(`continúa en ${minSeg(v.posicionSeg)}`)
  return partes.join(' · ')
}

const nombre = computed(() => {
  const d = leerSesion()?.data
  return (d?.primerNombre ?? '').toLowerCase().replace(/(^|\s)\S/g, (l: string) => l.toUpperCase())
})
const listaVideos = computed(() => [
  ...induccion.value.map((v, i) => ({ ...v, numero: i + 1 })),
  ...novedades.value.map((v) => ({ ...v, numero: 0 })),
])
const pendientesNovedad = computed(() => data.value?.estado.novedadesPendientes.length ?? 0)
const irAInicio = () => router.push('/home')
</script>

<template>
  <NavBar titulo="Tutoriales" />

  <div class="flex flex-col gap-3">
    <!-- Mismo banner que Inicio (Javier, 22-dic-2026: reutilizar los elementos que ya tiene el portal) -->
    <section
      class="mov-entrada relative overflow-hidden rounded-xl bg-[#283d98] text-white px-7 py-5 shadow-2xs"
      aria-label="Tutoriales"
    >
      <img
        src="/logo-idea-blanco.svg"
        alt=""
        aria-hidden="true"
        class="absolute -right-6 top-1/2 -translate-y-1/2 h-[150%] max-w-none opacity-[0.12] pointer-events-none select-none hidden sm:block"
      />
      <h1 class="relative text-3xl! font-bold! m-0! text-white!">
        Bienvenido<span v-if="nombre" class="text-3xl! font-bold">, {{ nombre }}</span>
      </h1>
      <p class="relative m-0 mt-1 text-white/85">
        {{
          bloqueado
            ? 'Antes de usar el portal mira los videos de tu perfil y aprueba la evaluación. Si sales, al volver continúas donde te quedaste.'
            : 'Tus videos de inducción y novedades quedan aquí por si tienes dudas.'
        }}
      </p>
    </section>

    <!-- Mismas tarjetas de indicadores que Inicio -->
    <div v-if="isLoading" class="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div v-for="i in 3" :key="i" class="bg-white dark:bg-zinc-800 rounded-xl p-5">
        <v-skeleton width="50%" height="0.8rem" class="mb-3" />
        <v-skeleton width="40%" height="2rem" class="mb-2" />
        <v-skeleton width="70%" height="0.8rem" />
      </div>
    </div>
    <div v-else class="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <TarjetaInicio titulo="Inducción" :orden="1">
        <div
          class="text-4xl! font-bold tracking-tight text-[#283d98] dark:text-[#8ea0f0] leading-tight tabular-nums"
        >
          {{ vistos }} de {{ induccion.length }}
        </div>
        <div class="text-xs! text-neutral-500 dark:text-zinc-400 mt-1">videos vistos</div>
        <!-- Un segmento por video (Refero 6.4.2) -->
        <div v-if="induccion.length" class="flex gap-1 mt-2" aria-hidden="true">
          <span
            v-for="v in induccion"
            :key="v.id"
            class="h-1 flex-1 rounded-full"
            :class="
              v.completado ? 'bg-[#283d98] dark:bg-[#8ea0f0]' : 'bg-neutral-200 dark:bg-zinc-700'
            "
          ></span>
        </div>
      </TarjetaInicio>
      <TarjetaInicio titulo="Novedades" :orden="2">
        <div
          class="text-4xl! font-bold tracking-tight text-[#283d98] dark:text-[#8ea0f0] leading-tight tabular-nums"
        >
          {{ pendientesNovedad }}
        </div>
        <div class="text-xs! text-neutral-500 dark:text-zinc-400 mt-1">obligatorias pendientes</div>
      </TarjetaInicio>
      <TarjetaInicio titulo="Evaluación" :orden="3">
        <template v-if="data?.induccionAprobada" #acciones>
          <v-button icon="pi pi-home" label="Ir a Inicio" size="small" @click="irAInicio" />
        </template>
        <div
          class="text-4xl! font-bold tracking-tight leading-tight"
          :class="
            induccion.length && !data?.induccionAprobada && vistos < induccion.length
              ? 'text-neutral-500 dark:text-zinc-400'
              : 'text-[#283d98] dark:text-[#8ea0f0]'
          "
        >
          {{ !induccion.length ? 'No aplica' : data?.induccionAprobada ? 'Aprobada' : 'Pendiente' }}
        </div>
        <div class="text-xs! text-neutral-500 dark:text-zinc-400 mt-1">
          {{
            !induccion.length
              ? 'tu perfil no tiene videos de inducción'
              : !data?.induccionAprobada && vistos < induccion.length
                ? `se abre al ver ${induccion.length === 1 ? 'el video' : `los ${induccion.length} videos`} · se aprueba con 100`
                : 'se aprueba con 100'
          }}
        </div>
      </TarjetaInicio>
    </div>

    <TarjetaInicio v-if="!isLoading && !data?.videos.length" :orden="2">
      <p class="text-sm! text-neutral-500 dark:text-zinc-400 m-0 py-4">
        Por ahora no hay tutoriales para tu perfil.
      </p>
    </TarjetaInicio>

    <div v-else-if="!isLoading" class="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-3 items-start">
      <!-- Lista con el mismo estilo que "Próximas capacitaciones" de Inicio -->
      <TarjetaInicio titulo="Videos" :orden="2">
        <ul class="list-none p-0 m-0 divide-y divide-neutral-200 dark:divide-zinc-700">
          <li
            v-for="v in listaVideos"
            :key="v.id"
            class="flex items-center gap-3 py-2.5 px-2 -mx-2 rounded-lg cursor-pointer group transition-colors duration-200"
            :class="v.id === elegidoId ? 'bg-[#eef1fc] dark:bg-[#8ea0f0]/10' : ''"
            role="button"
            tabindex="0"
            :aria-current="v.id === elegidoId"
            @click="elegidoId = v.id"
            @keydown.enter="elegidoId = v.id"
          >
            <div
              class="w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm! font-semibold transition-colors duration-200"
              :class="
                v.id === elegidoId
                  ? 'bg-[#283d98] text-white dark:bg-[#8ea0f0] dark:text-zinc-900'
                  : 'bg-[#283d98]/8 dark:bg-[#8ea0f0]/12 text-[#283d98] dark:text-[#8ea0f0]'
              "
            >
              <i v-if="v.esNovedad" class="pi pi-megaphone text-xs!" aria-hidden="true"></i>
              <template v-else>{{ v.numero }}</template>
            </div>
            <div class="min-w-0 flex-1">
              <div
                class="text-sm! text-neutral-800 dark:text-zinc-100 truncate transition-colors duration-150 group-hover:text-[#283d98] dark:group-hover:text-[#8ea0f0]"
                :class="v.id === elegidoId ? 'font-semibold' : 'font-medium'"
              >
                {{ v.titulo }}
              </div>
              <div class="text-xs! text-neutral-500 dark:text-zinc-400 truncate">
                {{ subtitulo(v) }}
              </div>
              <div
                v-if="avance(v) > 0"
                class="h-1 mt-1 rounded-full bg-neutral-200 dark:bg-zinc-700"
              >
                <div
                  class="h-full rounded-full transition-all duration-300"
                  :class="
                    v.completado
                      ? 'bg-green-600 dark:bg-green-400'
                      : 'bg-[#283d98] dark:bg-[#8ea0f0]'
                  "
                  :style="{ width: avance(v) + '%' }"
                ></div>
              </div>
            </div>
            <span class="shrink-0 w-9 text-right text-xs! tabular-nums">
              <i
                v-if="v.completado"
                class="pi pi-check-circle text-green-600 dark:text-green-400"
                aria-label="Visto"
              ></i>
              <b v-else-if="avance(v) > 0" class="text-[#283d98] dark:text-[#8ea0f0]"
                >{{ avance(v) }}%</b
              >
              <span v-else class="text-neutral-500 dark:text-zinc-400">{{
                minSeg(v.duracionSeg)
              }}</span>
            </span>
          </li>
        </ul>
      </TarjetaInicio>

      <div v-if="elegido" class="flex flex-col gap-3 min-w-0">
        <TarjetaInicio :titulo="elegido.titulo" :orden="3">
          <p
            v-if="elegido.descripcion"
            class="text-sm! text-neutral-500 dark:text-zinc-400 m-0 mb-3"
          >
            {{ elegido.descripcion }}
          </p>
          <ReproductorTutorial
            :key="elegido.id"
            :video="elegido"
            @completado="alCompletar"
            @avance="(m: number) => alAvanzar(elegido!.id, m)"
          />
        </TarjetaInicio>

        <!-- ¿Te sirvió? -->
        <TarjetaInicio
          v-if="elegido.completado && !opinado[elegido.id]"
          titulo="¿Te sirvió este video?"
          :orden="4"
        >
          <div class="grid grid-cols-1 gap-3">
            <div class="flex gap-3">
              <v-button
                icon="pi pi-thumbs-up"
                label="Si"
                size="small"
                severity="success"
                :disabled="enviandoOpinion"
                @click="opinar(true)"
              />
              <v-button
                icon="pi pi-thumbs-down"
                label="No"
                size="small"
                severity="danger"
                :disabled="enviandoOpinion"
                @click="opinar(false)"
              />
            </div>
            <div>
              <label :for="`duda-${elegido.id}`">¿Tienes otra duda? Escríbela aquí</label>
              <v-textarea
                :id="`duda-${elegido.id}`"
                fluid
                v-model="duda"
                rows="2"
                maxlength="500"
                autoResize
              />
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
        </TarjetaInicio>

        <!-- Evaluación de la novedad elegida -->
        <TarjetaInicio v-if="novedadPorEvaluar" titulo="Preguntas de la novedad" :orden="4">
          <EvaluacionTutorial
            :key="`n${elegido.id}`"
            tipo="NOVEDAD"
            :video-id="elegido.id"
            :titulo="elegido.titulo"
            @terminada="alTerminarEvaluacion"
          />
        </TarjetaInicio>
      </div>
    </div>

    <!-- Evaluación de la inducción (cuando ya vio todos los videos) -->
    <TarjetaInicio v-if="evaluacionInduccion" titulo="Evaluación de tu inducción" :orden="4">
      <EvaluacionTutorial
        tipo="INDUCCION"
        titulo="Ya viste todos los videos"
        @terminada="alTerminarEvaluacion"
      />
    </TarjetaInicio>
  </div>
</template>

<style scoped></style>
