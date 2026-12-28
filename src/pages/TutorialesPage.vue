<script setup lang="ts">
// Mis tutoriales (Javier, 22-dic-2026): inducción obligatoria del perfil, novedades y evaluación.
// 27-dic-2026 (Javier): sin banner; indicadores en una franja; videos, capítulos y evaluación en una
// sola columna lateral; al evaluar, el video se hace pequeño y se puede consultar; ¿Te sirvió? al terminar.
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import NavBar from '@/layout/NavBar.vue'
import TarjetaInicio from '@/components/inicio/components/TarjetaInicio.vue'
import { refrescarSesion } from '@/helper/sesionLocal'
import { mensajeError, mensajeOk } from '@/helper/mensajes'
import Swal from '@/helper/swal'
import ReproductorTutorial from '@/components/tutoriales/components/ReproductorTutorial.vue'
import EvaluacionTutorial from '@/components/tutoriales/components/EvaluacionTutorial.vue'
import {
  getMisTutoriales,
  postOpinion,
  type MiVideo,
  type ResultadoEvaluacion,
} from '@/components/tutoriales/services/tutoriales'

const route = useRoute()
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

// Aviso de videos obligatorios en mensaje emergente con letra grande (Javier, 28-dic-2026).
// Se muestra una vez por sesión, la primera vez que la persona entra aquí con el portal bloqueado.
const AVISO_OBLIGATORIO = 'tutoriales-aviso-obligatorio'
watch(
  bloqueado,
  (b) => {
    if (!b || sessionStorage.getItem(AVISO_OBLIGATORIO)) return
    sessionStorage.setItem(AVISO_OBLIGATORIO, '1')
    void Swal.fire({
      icon: 'info',
      title: 'Videos obligatorios',
      text: 'Antes de usar el portal mira los videos de tu perfil y aprueba la evaluación. Si sales, al volver continúas donde te quedaste.',
      customClass: { popup: 'aviso-grande' },
      allowOutsideClick: false,
    })
  },
  { immediate: true },
)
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

// ---------- Evaluación: se abre desde el renglón al final de los capítulos ----------
const evaluando = ref<{ tipo: 'INDUCCION' | 'NOVEDAD'; videoId?: number } | null>(null)
// Cambia al reprobar: el servidor reinicia el avance y el reproductor debe empezar de nuevo
const vuelta = ref(0)
const renglonEvaluacion = computed(() => {
  const v = elegido.value
  if (!v) return null
  if (v.esNovedad) {
    if (v.novedadAprobada) return { estado: 'aprobada' as const, texto: 'Aprobada' }
    if (novedadPorEvaluar.value) return { estado: 'lista' as const, texto: 'Lista para contestar' }
    if (v.pendiente && !v.completado)
      return { estado: 'cerrada' as const, texto: 'Se abre al terminar el video' }
    return null
  }
  if (!induccion.value.length) return null
  if (data.value?.induccionAprobada) return { estado: 'aprobada' as const, texto: 'Aprobada' }
  if (evaluacionInduccion.value) return { estado: 'lista' as const, texto: 'Lista para contestar' }
  const faltan = induccion.value.length - vistos.value
  return {
    estado: 'cerrada' as const,
    texto:
      induccion.value.length === 1
        ? 'Se abre al terminar el video'
        : `Se abre al ver los ${induccion.value.length} videos (faltan ${faltan})`,
  }
})
const comenzarEvaluacion = () => {
  const v = elegido.value
  if (!v || renglonEvaluacion.value?.estado !== 'lista') return
  evaluando.value = v.esNovedad ? { tipo: 'NOVEDAD', videoId: v.id } : { tipo: 'INDUCCION' }
}

const alTerminarEvaluacion = async (r: ResultadoEvaluacion) => {
  await refrescarSesion()
  await refetch()
  queryClient.invalidateQueries()
  if (!r.aprobada && r.repetir[0]) elegidoId.value = r.repetir[0].id
}
const alCerrarEvaluacion = (r: ResultadoEvaluacion | null) => {
  evaluando.value = null
  if (r && !r.aprobada) vuelta.value++
  if (r?.aprobada) mensajeOk('Evaluación aprobada')
}

// ---------- Capítulos en la columna lateral (el reproductor avisa dónde va) ----------
const reproductor = ref<{ irA: (s: number) => void } | null>(null)
const pos = ref({ actual: 0, permitidoHasta: 0 })
watch(elegidoId, () => (pos.value = { actual: 0, permitidoHasta: 0 }))
const capActual = computed(() => {
  let i = -1
  elegido.value?.capitulos.forEach((c, n) => {
    if (pos.value.actual >= c.segundo) i = n
  })
  return i
})
const capCerrado = (seg: number) => seg > pos.value.permitidoHasta

// ---------- ¿Te sirvió? / Tengo otra duda ----------
const duda = ref('')
const conDuda = ref(false)
const enviandoOpinion = ref(false)
const opinado = ref<Record<number, boolean>>({})
const opinar = async (util: boolean | null) => {
  if (!elegido.value) return
  enviandoOpinion.value = true
  try {
    await postOpinion(elegido.value.id, util, duda.value.trim() || null)
    opinado.value[elegido.value.id] = true
    duda.value = ''
    conDuda.value = false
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

const listaVideos = computed(() => [
  ...induccion.value.map((v, i) => ({ ...v, numero: i + 1 })),
  ...novedades.value.map((v) => ({ ...v, numero: 0 })),
])
const pendientesNovedad = computed(() => data.value?.estado.novedadesPendientes.length ?? 0)
</script>

<template>
  <NavBar titulo="Tutoriales" />

  <div class="flex flex-col gap-3">
    <!-- Indicadores en una franja (Javier, 27-dic-2026: sin banner y ocupando menos espacio) -->
    <section
      class="mov-entrada bg-white dark:bg-zinc-800 rounded-xl shadow-2xs px-4 py-2.5 flex flex-wrap items-center gap-x-6 gap-y-2"
      aria-label="Tu avance"
    >
      <template v-if="isLoading">
        <v-skeleton v-for="i in 3" :key="i" width="10rem" height="1.4rem" />
      </template>
      <template v-else>
        <div class="flex items-center gap-2">
          <span
            class="text-xs! font-semibold uppercase tracking-wider text-neutral-500 dark:text-zinc-400"
            >Inducción</span
          >
          <b class="text-lg! text-[#283d98] dark:text-[#8ea0f0] tabular-nums"
            >{{ vistos }} de {{ induccion.length }}</b
          >
          <span class="text-xs! text-neutral-500 dark:text-zinc-400">videos vistos</span>
          <span v-if="induccion.length" class="flex gap-1 w-20" aria-hidden="true">
            <span
              v-for="v in induccion"
              :key="v.id"
              class="h-1 flex-1 rounded-full"
              :class="
                v.completado ? 'bg-[#283d98] dark:bg-[#8ea0f0]' : 'bg-neutral-200 dark:bg-zinc-700'
              "
            ></span>
          </span>
        </div>
        <span
          class="hidden sm:block h-6 w-px bg-neutral-200 dark:bg-zinc-700"
          aria-hidden="true"
        ></span>
        <div class="flex items-center gap-2">
          <span
            class="text-xs! font-semibold uppercase tracking-wider text-neutral-500 dark:text-zinc-400"
            >Novedades</span
          >
          <b class="text-lg! text-[#283d98] dark:text-[#8ea0f0] tabular-nums">{{
            pendientesNovedad
          }}</b>
          <span class="text-xs! text-neutral-500 dark:text-zinc-400">obligatorias pendientes</span>
        </div>
        <span
          class="hidden sm:block h-6 w-px bg-neutral-200 dark:bg-zinc-700"
          aria-hidden="true"
        ></span>
        <div class="flex items-center gap-2">
          <span
            class="text-xs! font-semibold uppercase tracking-wider text-neutral-500 dark:text-zinc-400"
            >Evaluación</span
          >
          <b
            class="text-lg!"
            :class="
              data?.induccionAprobada
                ? 'text-green-600 dark:text-green-400'
                : 'text-[#283d98] dark:text-[#8ea0f0]'
            "
            >{{
              !induccion.length ? 'No aplica' : data?.induccionAprobada ? 'Aprobada' : 'Pendiente'
            }}</b
          >
          <span v-if="induccion.length" class="text-xs! text-neutral-500 dark:text-zinc-400"
            >se aprueba con 100</span
          >
        </div>
        <span class="flex-1"></span>
        <p
          v-if="route.query.motivo === 'funcion' && elegido?.pendiente"
          class="basis-full m-0 text-xs! text-neutral-600 dark:text-zinc-300"
        >
          <i
            class="pi pi-info-circle text-[#283d98] dark:text-[#8ea0f0] mr-1"
            aria-hidden="true"
          ></i>
          Para usar esa función, primero mira «{{ elegido.titulo }}» ({{
            minSeg(elegido.duracionSeg)
          }}) y aprueba sus preguntas. Después vuelves a donde estabas.
        </p>
      </template>
    </section>

    <TarjetaInicio v-if="!isLoading && !data?.videos.length" :orden="2">
      <p class="text-sm! text-neutral-500 dark:text-zinc-400 m-0 py-4">
        Por ahora no hay tutoriales para tu perfil.
      </p>
    </TarjetaInicio>

    <div
      v-else-if="!isLoading && elegido"
      class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-3 items-start"
    >
      <!-- Video (y, al evaluar, video pequeño a un lado de las preguntas) -->
      <TarjetaInicio :titulo="elegido.titulo" :orden="2">
        <p v-if="elegido.descripcion" class="text-sm! text-neutral-500 dark:text-zinc-400 m-0 mb-3">
          {{ elegido.descripcion }}
        </p>
        <div
          class="grid gap-4 items-start"
          :class="evaluando ? 'xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]' : 'grid-cols-1'"
        >
          <div class="min-w-0" :class="evaluando ? 'xl:sticky xl:top-3' : ''">
            <ReproductorTutorial
              ref="reproductor"
              :key="`${elegido.id}-${vuelta}`"
              :video="elegido"
              capitulos-aparte
              @completado="alCompletar"
              @avance="(m: number) => alAvanzar(elegido!.id, m)"
              @estado="(s) => (pos = s)"
            >
              <!-- ¿Te sirvió? en el momento en que termina el video (Javier, 27-dic-2026) -->
              <template #final="{ repetir }">
                <div class="w-full max-w-md grid gap-3 text-center">
                  <template v-if="!opinado[elegido.id]">
                    <p class="m-0 text-lg! font-semibold">¿Te sirvió este video?</p>
                    <div class="flex justify-center gap-3">
                      <v-button
                        icon="pi pi-thumbs-up"
                        label="Sí"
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
                      <v-button
                        icon="pi pi-question-circle"
                        label="Tengo una duda"
                        size="small"
                        severity="secondary"
                        :disabled="enviandoOpinion"
                        @click="conDuda = !conDuda"
                      />
                    </div>
                    <div v-if="conDuda" class="grid gap-2 text-left">
                      <v-textarea
                        :id="`duda-${elegido.id}`"
                        v-model="duda"
                        rows="2"
                        maxlength="500"
                        autoResize
                        fluid
                        placeholder="Escribe tu duda"
                        aria-label="Tu duda"
                      />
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
                  </template>
                  <p v-else class="m-0">
                    <i class="pi pi-check-circle text-green-400 mr-1"></i>¡Gracias! Tu comentario
                    llegó al Administrador.
                  </p>
                  <div class="flex justify-center gap-3">
                    <v-button
                      icon="pi pi-replay"
                      label="Ver de nuevo"
                      size="small"
                      text
                      class="text-white!"
                      @click="repetir"
                    />
                    <v-button
                      v-if="renglonEvaluacion?.estado === 'lista' && !evaluando"
                      icon="pi pi-check-square"
                      label="Comenzar evaluación"
                      size="small"
                      @click="comenzarEvaluacion"
                    />
                  </div>
                </div>
              </template>
            </ReproductorTutorial>
          </div>
          <div v-if="evaluando" class="min-w-0">
            <div
              class="text-xs! font-semibold uppercase tracking-wider text-neutral-500 dark:text-zinc-400 mb-2"
            >
              {{
                evaluando.tipo === 'NOVEDAD'
                  ? 'Preguntas de la novedad'
                  : 'Evaluación de tu inducción'
              }}
            </div>
            <p class="text-xs! text-neutral-500 dark:text-zinc-400 m-0 mb-3">
              Si tienes duda, puedes regresar el video mientras contestas.
            </p>
            <EvaluacionTutorial
              :key="`e${evaluando.tipo}${evaluando.videoId ?? ''}`"
              :tipo="evaluando.tipo"
              :video-id="evaluando.videoId"
              :titulo="elegido.titulo"
              auto-iniciar
              @terminada="alTerminarEvaluacion"
              @cerrar="alCerrarEvaluacion"
            />
          </div>
        </div>
      </TarjetaInicio>

      <!-- Columna lateral: videos, capítulos y evaluación (Javier, 27-dic-2026: todo de un lado) -->
      <TarjetaInicio titulo="Videos" :orden="3">
        <ul class="list-none p-0 m-0 divide-y divide-neutral-200 dark:divide-zinc-700">
          <li
            v-for="v in listaVideos"
            :key="v.id"
            class="flex items-center gap-3 py-2 px-2 -mx-2 rounded-lg cursor-pointer group transition-colors duration-200"
            :class="v.id === elegidoId ? 'bg-[#eef1fc] dark:bg-[#8ea0f0]/10' : ''"
            role="button"
            tabindex="0"
            :aria-current="v.id === elegidoId"
            @click="!evaluando && (elegidoId = v.id)"
            @keydown.enter="!evaluando && (elegidoId = v.id)"
          >
            <div
              class="w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs! font-semibold transition-colors duration-200"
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

        <template v-if="elegido.capitulos.length">
          <div
            class="text-xs! font-semibold uppercase tracking-wider text-neutral-500 dark:text-zinc-400 mt-4 mb-1"
          >
            Capítulos
          </div>
          <ul class="list-none p-0 m-0 divide-y divide-neutral-200 dark:divide-zinc-700">
            <li v-for="(c, n) in elegido.capitulos" :key="c.segundo">
              <button
                type="button"
                class="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-sm! transition-colors duration-200"
                :class="[
                  n === capActual ? 'bg-[#eef1fc] dark:bg-[#8ea0f0]/14 font-semibold' : '',
                  capCerrado(c.segundo)
                    ? 'text-neutral-400 dark:text-zinc-500 cursor-not-allowed'
                    : 'hover:bg-neutral-100 dark:hover:bg-zinc-700',
                ]"
                :disabled="capCerrado(c.segundo)"
                @click="reproductor?.irA(c.segundo)"
              >
                <i
                  class="pi text-xs!"
                  :class="
                    n === capActual
                      ? 'pi-play-circle text-[#283d98] dark:text-[#8ea0f0]'
                      : capCerrado(c.segundo)
                        ? 'pi-lock'
                        : 'pi-check-circle text-green-600 dark:text-green-400'
                  "
                ></i>
                <span class="tabular-nums text-neutral-500 dark:text-zinc-400 w-9">{{
                  minSeg(c.segundo)
                }}</span>
                <span class="truncate">{{ c.titulo }}</span>
              </button>
            </li>
          </ul>
          <p class="text-xs! text-neutral-500 dark:text-zinc-400 mt-1 mb-0">
            Los capítulos aún no vistos se desbloquean al llegar a ellos.
          </p>
        </template>

        <!-- Evaluación: el usuario sabe desde el inicio que al final hay preguntas -->
        <div
          v-if="renglonEvaluacion"
          class="mt-3 flex items-center gap-2 rounded-lg px-3 py-2"
          :class="
            renglonEvaluacion.estado === 'lista'
              ? 'bg-[#eef1fc] dark:bg-[#8ea0f0]/14'
              : 'bg-neutral-100 dark:bg-zinc-700/50'
          "
        >
          <i
            class="pi"
            :class="{
              'pi-lock text-neutral-400 dark:text-zinc-500': renglonEvaluacion.estado === 'cerrada',
              'pi-check-square text-[#283d98] dark:text-[#8ea0f0]':
                renglonEvaluacion.estado === 'lista',
              'pi-check-circle text-green-600 dark:text-green-400':
                renglonEvaluacion.estado === 'aprobada',
            }"
            aria-hidden="true"
          ></i>
          <div class="min-w-0 flex-1">
            <div class="text-sm! font-semibold text-neutral-800 dark:text-zinc-100">Evaluación</div>
            <div class="text-xs! text-neutral-500 dark:text-zinc-400">
              {{ evaluando ? 'En curso' : renglonEvaluacion.texto }} · se aprueba con 100
            </div>
          </div>
          <v-button
            v-if="renglonEvaluacion.estado === 'lista' && !evaluando"
            label="Comenzar"
            size="small"
            @click="comenzarEvaluacion"
          />
        </div>

        <!-- ¿Te sirvió? por si no contestó al terminar el video -->
        <div
          v-if="elegido.completado && !opinado[elegido.id] && !evaluando"
          class="mt-3 flex items-center gap-2 text-sm!"
        >
          <span class="flex-1 text-neutral-600 dark:text-zinc-300">¿Te sirvió este video?</span>
          <v-button
            icon="pi pi-thumbs-up"
            size="small"
            text
            severity="success"
            aria-label="Sí me sirvió"
            v-tooltip.top="'Sí'"
            :disabled="enviandoOpinion"
            @click="opinar(true)"
          />
          <v-button
            icon="pi pi-thumbs-down"
            size="small"
            text
            severity="danger"
            aria-label="No me sirvió"
            v-tooltip.top="'No'"
            :disabled="enviandoOpinion"
            @click="opinar(false)"
          />
        </div>
      </TarjetaInicio>
    </div>
  </div>
</template>

<style scoped></style>
