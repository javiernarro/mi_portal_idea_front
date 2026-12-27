<script setup lang="ts">
// Reproductor de tutoriales (Javier, 22-dic-2026):
// - Video en pedazos cifrados (HLS) que solo entrega la API con la sesión.
// - Sin opción de descargar, sin cambiar la velocidad, sin clic derecho y sin imagen en imagen.
// - Solo se puede regresar; adelantar no (ni con la barra ni con los capítulos).
// - Si cambia de pestaña, el video se pausa. Reanuda donde se quedó.
// - Marca de agua con el nombre del usuario, que cambia de lugar.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type Hls from 'hls.js'
import { leerSesion } from '@/helper/sesionLocal'
import { postAvance, urlListaVideo, urlSubtitulos, type MiVideo } from '../services/tutoriales'

// capitulosAparte (Javier, 27-dic-2026): la página muestra los capítulos en su columna lateral.
const props = defineProps<{ video: MiVideo; revision?: boolean; capitulosAparte?: boolean }>()
const emit = defineEmits<{
  (e: 'completado'): void
  (e: 'avance', maxVisto: number): void
  (e: 'estado', s: { actual: number; permitidoHasta: number }): void
}>()

const contenedor = ref<HTMLDivElement>()
const elVideo = ref<HTMLVideoElement>()
const reproduciendo = ref(false)
const actual = ref(0)
const duracion = ref(props.video.duracionSeg || 0)
const maxVisto = ref(props.video.maxVistoSeg || 0)
const silencio = ref(false)
const volumen = ref(1)
const conSubtitulos = ref(true)
const pantallaCompleta = ref(false)
const error = ref('')
const cargando = ref(true)
// Al terminar se muestra lo que la página ponga en el slot "final" (¿Te sirvió?)
const terminado = ref(false)
let hls: Hls | null = null
let ultimoAviso = 0
let enviando = false

// ---------- Marca de agua: solo el nombre del usuario (Javier, 22-dic-2026) ----------
const nombre = computed(() => {
  const d = leerSesion()?.data
  return [d?.primerNombre, d?.segundoNombre, d?.apellidoPaterno, d?.apellidoMaterno]
    .filter(Boolean)
    .join(' ')
})
const POSICIONES = [
  'top-[12%] left-[8%]',
  'top-[12%] right-[8%]',
  'bottom-[22%] left-[10%]',
  'bottom-[22%] right-[10%]',
  'top-[45%] left-[30%]',
]
const posicion = ref(0)
let relojMarca: number | undefined

const formato = (s: number) => {
  const t = Math.max(0, Math.floor(s))
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}
const permitidoHasta = computed(() =>
  props.revision ? duracion.value : Math.max(maxVisto.value, 0),
)
// Capítulo en el que va el video (el último que ya empezó)
const capActual = computed(() => {
  let i = -1
  props.video.capitulos.forEach((c, n) => {
    if (actual.value >= c.segundo) i = n
  })
  return i
})
watch([actual, permitidoHasta], () =>
  emit('estado', { actual: actual.value, permitidoHasta: permitidoHasta.value }),
)
const porcentaje = (s: number) => (duracion.value ? Math.min(100, (s * 100) / duracion.value) : 0)

// ---------- Avance al servidor (cada 5 s, al pausar y al terminar) ----------
const avisar = async (termino = false) => {
  if (props.revision || enviando) return
  const v = elVideo.value
  if (!v) return
  enviando = true
  try {
    const r = await postAvance(props.video.id, Math.floor(v.currentTime), termino)
    maxVisto.value = Math.max(maxVisto.value, r.maxVistoSeg)
    emit('avance', maxVisto.value)
    if (r.completado) emit('completado')
  } catch {
    /* sin red: se reintenta en el siguiente aviso */
  } finally {
    enviando = false
    ultimoAviso = Date.now()
  }
}

const alActualizar = () => {
  const v = elVideo.value!
  actual.value = v.currentTime
  // Lo visto en esta pantalla también cuenta para poder regresar dentro de lo ya visto
  if (v.currentTime > maxVisto.value && v.currentTime - maxVisto.value < 2)
    maxVisto.value = v.currentTime
  if (!props.revision && reproduciendo.value && Date.now() - ultimoAviso > 5000) void avisar()
}

// Adelantar no se permite: si de alguna forma se intenta, regresa a lo último visto
const alBuscar = () => {
  const v = elVideo.value!
  if (!props.revision && v.currentTime > permitidoHasta.value + 1)
    v.currentTime = permitidoHasta.value
}
const alCambiarVelocidad = () => {
  const v = elVideo.value!
  if (v.playbackRate !== 1) v.playbackRate = 1
}

const alternar = () => {
  const v = elVideo.value
  if (!v || error.value) return
  if (v.paused) void v.play()
  else v.pause()
}
const regresar = (seg = 10) => {
  const v = elVideo.value
  if (v) v.currentTime = Math.max(0, v.currentTime - seg)
}
const irA = (seg: number) => {
  const v = elVideo.value
  if (!v) return
  if (!props.revision && seg > permitidoHasta.value) return
  v.currentTime = seg
}
const verDeNuevo = () => {
  terminado.value = false
  irA(0)
  void elVideo.value?.play()
}
defineExpose({ irA })
const clicBarra = (e: MouseEvent) => {
  const barra = e.currentTarget as HTMLElement
  const r = barra.getBoundingClientRect()
  irA(((e.clientX - r.left) / r.width) * duracion.value)
}
const alternarSilencio = () => {
  silencio.value = !silencio.value
  if (elVideo.value) elVideo.value.muted = silencio.value
}
watch(volumen, (v) => {
  if (elVideo.value) elVideo.value.volume = v
})
const alternarSubtitulos = () => {
  conSubtitulos.value = !conSubtitulos.value
  const t = elVideo.value?.textTracks?.[0]
  if (t) t.mode = conSubtitulos.value ? 'showing' : 'hidden'
}
const alternarPantalla = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await contenedor.value?.requestFullscreen()
}
const alCambiarPantalla = () => (pantallaCompleta.value = !!document.fullscreenElement)

// Al cambiar de pestaña o minimizar, se pausa
const alCambiarVisibilidad = () => {
  if (document.hidden && elVideo.value && !elVideo.value.paused) {
    elVideo.value.pause()
    void avisar()
  }
}
const sinMenu = (e: Event) => e.preventDefault()

onMounted(async () => {
  const v = elVideo.value!
  v.disablePictureInPicture = true
  document.addEventListener('visibilitychange', alCambiarVisibilidad)
  document.addEventListener('fullscreenchange', alCambiarPantalla)
  relojMarca = window.setInterval(
    () => (posicion.value = (posicion.value + 1) % POSICIONES.length),
    15000,
  )
  const { default: HlsJs } = await import('hls.js')
  if (!HlsJs.isSupported()) {
    error.value =
      'Tu navegador no puede reproducir este video. Usa Google Chrome o Microsoft Edge actualizados.'
    cargando.value = false
    return
  }
  hls = new HlsJs({
    enableWorker: true,
    maxBufferLength: 30,
    xhrSetup: (xhr) => {
      xhr.withCredentials = true
    },
  })
  hls.on(HlsJs.Events.MANIFEST_PARSED, () => {
    cargando.value = false
    const inicio = Math.min(props.video.posicionSeg || 0, permitidoHasta.value)
    if (inicio > 0) v.currentTime = inicio
  })
  hls.on(HlsJs.Events.ERROR, (_e, data) => {
    if (data.fatal) {
      error.value =
        'No se pudo cargar el video. Recarga la página; si sigue igual, avisa a Soporte.'
      cargando.value = false
      hls?.destroy()
      hls = null
    }
  })
  hls.loadSource(urlListaVideo(props.video.id))
  hls.attachMedia(v)
})

onBeforeUnmount(() => {
  if (reproduciendo.value) void avisar()
  document.removeEventListener('visibilitychange', alCambiarVisibilidad)
  document.removeEventListener('fullscreenchange', alCambiarPantalla)
  window.clearInterval(relojMarca)
  hls?.destroy()
  hls = null
})

const alPausar = () => {
  reproduciendo.value = false
  void avisar()
}

const alTerminar = () => {
  reproduciendo.value = false
  terminado.value = true
  void avisar(true)
}
</script>

<template>
  <!-- Refero (Javier, 23-dic-2026): capítulos en lista a un lado del video -->
  <div
    class="grid gap-4"
    :class="video.capitulos.length && !capitulosAparte ? 'lg:grid-cols-[minmax(0,1fr)_14rem]' : ''"
  >
    <div
      ref="contenedor"
      class="relative w-full aspect-video bg-black rounded-lg overflow-hidden select-none"
      @contextmenu="sinMenu"
    >
      <video
        ref="elVideo"
        class="w-full h-full"
        playsinline
        crossorigin="use-credentials"
        controlslist="nodownload noplaybackrate noremoteplayback"
        disablepictureinpicture
        disableremoteplayback
        @contextmenu="sinMenu"
        @click="alternar"
        @play="((reproduciendo = true), (terminado = false))"
        @pause="alPausar"
        @timeupdate="alActualizar"
        @seeking="alBuscar"
        @ratechange="alCambiarVelocidad"
        @loadedmetadata="duracion = elVideo?.duration || duracion"
        @ended="alTerminar"
      >
        <track
          v-if="video.subtitulos"
          kind="subtitles"
          srclang="es"
          label="Español"
          :src="urlSubtitulos(video.id)"
          default
        />
      </video>

      <!-- Marca de agua: nombre del usuario -->
      <div
        v-if="nombre"
        class="marca-agua pointer-events-none absolute text-white/55 text-sm md:text-base font-semibold tracking-wide transition-all duration-300"
        :class="POSICIONES[posicion]"
        aria-hidden="true"
      >
        {{ nombre }}
      </div>

      <!-- Al terminar: lo que ponga la página (¿Te sirvió?), sobre el video -->
      <div
        v-if="terminado && $slots.final && !cargando && !error"
        class="absolute inset-0 flex items-center justify-center p-4 bg-black/70 text-white z-10"
      >
        <slot name="final" :repetir="verDeNuevo" />
      </div>

      <!-- Pantalla de inicio / pausa: botón azul con "Continuar desde" -->
      <button
        v-if="!reproduciendo && !cargando && !error && !(terminado && $slots.final)"
        type="button"
        class="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white bg-black/30 cursor-pointer"
        :aria-label="actual > 0 ? `Continuar desde ${formato(actual)}` : 'Reproducir'"
        @click="alternar"
      >
        <span
          class="w-16 h-16 rounded-full bg-[#283d98] ring-8 ring-[#283d98]/30 flex items-center justify-center"
        >
          <i class="pi pi-play text-2xl! ml-1"></i>
        </span>
        <span class="text-sm drop-shadow">{{
          actual > 0 ? `Continuar desde ${formato(actual)}` : 'Reproducir'
        }}</span>
      </button>

      <div v-if="cargando" class="absolute inset-0 flex items-center justify-center">
        <v-progressspinner style="width: 48px; height: 48px" strokeWidth="4" />
      </div>
      <div
        v-if="error"
        class="absolute inset-0 flex items-center justify-center p-6 text-center text-white bg-black/80"
      >
        {{ error }}
      </div>

      <!-- Controles propios: sin descarga ni velocidad -->
      <div
        class="absolute bottom-0 inset-x-0 px-3 pb-2 pt-6 bg-gradient-to-t from-black/80 to-transparent text-white"
      >
        <div
          class="barra-video relative h-2 rounded cursor-pointer"
          role="slider"
          :aria-valuenow="Math.floor(actual)"
          aria-valuemin="0"
          :aria-valuemax="Math.floor(duracion)"
          aria-label="Avance del video"
          @click="clicBarra"
        >
          <div
            class="absolute inset-y-0 left-0 rounded bg-white/40"
            :style="{ width: porcentaje(permitidoHasta) + '%' }"
          ></div>
          <div
            class="absolute inset-y-0 left-0 rounded bg-[#8ea0f0]"
            :style="{ width: porcentaje(actual) + '%' }"
          ></div>
          <span
            v-for="c in video.capitulos"
            :key="c.segundo"
            class="absolute -top-1 h-4 w-2 -ml-1 flex justify-center"
            :style="{ left: porcentaje(c.segundo) + '%' }"
            v-tooltip.top="`${formato(c.segundo)} · ${c.titulo}`"
            ><span class="h-full w-0.5 bg-white/80"></span
          ></span>
        </div>
        <div class="flex items-center gap-1 mt-1">
          <v-button
            :icon="reproduciendo ? 'pi pi-pause' : 'pi pi-play'"
            text
            rounded
            size="small"
            class="text-white!"
            :aria-label="reproduciendo ? 'Pausar' : 'Reproducir'"
            @click="alternar"
          />
          <v-button
            icon="pi pi-replay"
            text
            rounded
            size="small"
            class="text-white!"
            aria-label="Regresar 10 segundos"
            v-tooltip.top="'Regresar 10 s'"
            @click="regresar(10)"
          />
          <v-button
            :icon="silencio ? 'pi pi-volume-off' : 'pi pi-volume-up'"
            text
            rounded
            size="small"
            class="text-white!"
            :aria-label="silencio ? 'Con sonido' : 'Silenciar'"
            @click="alternarSilencio"
          />
          <input
            v-model.number="volumen"
            type="range"
            min="0"
            max="1"
            step="0.05"
            class="w-20 accent-[#8ea0f0]"
            aria-label="Volumen"
          />
          <span class="text-xs! ml-2 tabular-nums"
            >{{ formato(actual) }} / {{ formato(duracion) }}</span
          >
          <span class="flex-1"></span>
          <v-button
            v-if="video.subtitulos"
            icon="pi pi-align-center"
            text
            rounded
            size="small"
            :class="conSubtitulos ? 'text-white!' : 'text-white/50!'"
            aria-label="Subtítulos"
            v-tooltip.top="conSubtitulos ? 'Ocultar subtítulos' : 'Mostrar subtítulos'"
            @click="alternarSubtitulos"
          />
          <v-button
            :icon="pantallaCompleta ? 'pi pi-window-minimize' : 'pi pi-window-maximize'"
            text
            rounded
            size="small"
            class="text-white!"
            aria-label="Pantalla completa"
            @click="alternarPantalla"
          />
        </div>
      </div>
    </div>

    <!-- Capítulos: ✓ vistos, ▶ actual, candado los que aún no se ven (no se puede adelantar) -->
    <aside v-if="video.capitulos.length && !capitulosAparte">
      <div
        class="text-[11px]! font-semibold tracking-wider uppercase text-neutral-500 dark:text-zinc-400 mb-1"
      >
        Capítulos
      </div>
      <ul class="divide-y divide-neutral-200 dark:divide-zinc-700">
        <li v-for="(c, n) in video.capitulos" :key="c.segundo">
          <button
            type="button"
            class="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-colors duration-200"
            :class="[
              n === capActual ? 'bg-[#eef1fc] dark:bg-[#8ea0f0]/14 font-semibold' : '',
              !revision && c.segundo > permitidoHasta
                ? 'text-neutral-400 dark:text-zinc-500 cursor-not-allowed'
                : 'hover:bg-neutral-100 dark:hover:bg-zinc-800',
            ]"
            :disabled="!revision && c.segundo > permitidoHasta"
            @click="irA(c.segundo)"
          >
            <i
              class="pi text-xs!"
              :class="
                n === capActual
                  ? 'pi-play-circle text-[#283d98] dark:text-[#8ea0f0]'
                  : !revision && c.segundo > permitidoHasta
                    ? 'pi-lock'
                    : 'pi-check-circle text-green-600 dark:text-green-400'
              "
            ></i>
            <span class="tabular-nums text-neutral-500 dark:text-zinc-400 w-9">{{
              formato(c.segundo)
            }}</span>
            <span class="truncate">{{ c.titulo }}</span>
          </button>
        </li>
      </ul>
      <p v-if="!revision" class="text-xs! text-neutral-500 dark:text-zinc-400 mt-2">
        Los capítulos aún no vistos se desbloquean al llegar a ellos.
      </p>
    </aside>
  </div>
</template>

<style scoped>
/* Marca de agua (Javier, 27-dic-2026): se lee sobre pantallas blancas y oscuras */
.marca-agua {
  text-shadow:
    0 0 2px rgba(0, 0, 0, 0.55),
    0 1px 3px rgba(0, 0, 0, 0.35);
}
/* Barra: azul lo visto, gris claro hasta donde puede regresar, rayado lo que aún no se ve */
.barra-video {
  background: repeating-linear-gradient(
    -45deg,
    rgba(255, 255, 255, 0.28) 0 4px,
    rgba(255, 255, 255, 0.1) 4px 8px
  );
}
</style>
