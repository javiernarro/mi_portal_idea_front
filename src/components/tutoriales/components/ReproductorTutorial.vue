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

const props = defineProps<{ video: MiVideo; revision?: boolean }>()
const emit = defineEmits<{ (e: 'completado'): void; (e: 'avance', maxVisto: number): void }>()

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
let hls: Hls | null = null
let ultimoAviso = 0
let enviando = false

// ---------- Marca de agua: solo el nombre del usuario (Javier, 22-dic-2026) ----------
const nombre = computed(() => {
  const d = leerSesion()?.data
  return [d?.primerNombre, d?.segundoNombre, d?.apellidoPaterno, d?.apellidoMaterno].filter(Boolean).join(' ')
})
const POSICIONES = ['top-[12%] left-[8%]', 'top-[12%] right-[8%]', 'bottom-[22%] left-[10%]', 'bottom-[22%] right-[10%]', 'top-[45%] left-[30%]']
const posicion = ref(0)
let relojMarca: number | undefined

const formato = (s: number) => {
  const t = Math.max(0, Math.floor(s))
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}
const permitidoHasta = computed(() => (props.revision ? duracion.value : Math.max(maxVisto.value, 0)))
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
  if (v.currentTime > maxVisto.value && v.currentTime - maxVisto.value < 2) maxVisto.value = v.currentTime
  if (!props.revision && reproduciendo.value && Date.now() - ultimoAviso > 5000) void avisar()
}

// Adelantar no se permite: si de alguna forma se intenta, regresa a lo último visto
const alBuscar = () => {
  const v = elVideo.value!
  if (!props.revision && v.currentTime > permitidoHasta.value + 1) v.currentTime = permitidoHasta.value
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
  relojMarca = window.setInterval(() => (posicion.value = (posicion.value + 1) % POSICIONES.length), 15000)
  const { default: HlsJs } = await import('hls.js')
  if (!HlsJs.isSupported()) {
    error.value = 'Tu navegador no puede reproducir este video. Usa Google Chrome o Microsoft Edge actualizados.'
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
      error.value = 'No se pudo cargar el video. Recarga la página; si sigue igual, avisa a Soporte.'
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

const alTerminar = () => {
  reproduciendo.value = false
  void avisar(true)
}
</script>

<template>
  <div class="flex flex-col gap-3">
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
        @play="reproduciendo = true"
        @pause="reproduciendo = false; avisar()"
        @timeupdate="alActualizar"
        @seeking="alBuscar"
        @ratechange="alCambiarVelocidad"
        @loadedmetadata="duracion = elVideo?.duration || duracion"
        @ended="alTerminar"
      >
        <track v-if="video.subtitulos" kind="subtitles" srclang="es" label="Español" :src="urlSubtitulos(video.id)" default />
      </video>

      <!-- Marca de agua: nombre del usuario -->
      <div
        v-if="nombre"
        class="pointer-events-none absolute text-white/35 text-sm md:text-base font-semibold tracking-wide transition-all duration-300 drop-shadow"
        :class="POSICIONES[posicion]"
        aria-hidden="true"
      >
        {{ nombre }}
      </div>

      <div v-if="cargando" class="absolute inset-0 flex items-center justify-center">
        <v-progressspinner style="width: 48px; height: 48px" strokeWidth="4" />
      </div>
      <div v-if="error" class="absolute inset-0 flex items-center justify-center p-6 text-center text-white bg-black/80">
        {{ error }}
      </div>

      <!-- Controles propios: sin descarga ni velocidad -->
      <div class="absolute bottom-0 inset-x-0 px-3 pb-2 pt-6 bg-gradient-to-t from-black/80 to-transparent text-white">
        <div class="relative h-2 rounded bg-white/25 cursor-pointer" role="slider" :aria-valuenow="Math.floor(actual)" aria-valuemin="0" :aria-valuemax="Math.floor(duracion)" aria-label="Avance del video" @click="clicBarra">
          <div class="absolute inset-y-0 left-0 rounded bg-white/40" :style="{ width: porcentaje(permitidoHasta) + '%' }"></div>
          <div class="absolute inset-y-0 left-0 rounded bg-[#8ea0f0]" :style="{ width: porcentaje(actual) + '%' }"></div>
          <span
            v-for="c in video.capitulos"
            :key="c.segundo"
            class="absolute top-0 h-2 w-0.5 bg-white/80"
            :style="{ left: porcentaje(c.segundo) + '%' }"
          ></span>
        </div>
        <div class="flex items-center gap-1 mt-1">
          <v-button :icon="reproduciendo ? 'pi pi-pause' : 'pi pi-play'" text rounded size="small" class="text-white!" :aria-label="reproduciendo ? 'Pausar' : 'Reproducir'" @click="alternar" />
          <v-button icon="pi pi-replay" text rounded size="small" class="text-white!" aria-label="Regresar 10 segundos" v-tooltip.top="'Regresar 10 s'" @click="regresar(10)" />
          <v-button :icon="silencio ? 'pi pi-volume-off' : 'pi pi-volume-up'" text rounded size="small" class="text-white!" :aria-label="silencio ? 'Con sonido' : 'Silenciar'" @click="alternarSilencio" />
          <input v-model.number="volumen" type="range" min="0" max="1" step="0.05" class="w-20 accent-[#8ea0f0]" aria-label="Volumen" />
          <span class="text-xs! ml-2 tabular-nums">{{ formato(actual) }} / {{ formato(duracion) }}</span>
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
          <v-button :icon="pantallaCompleta ? 'pi pi-window-minimize' : 'pi pi-window-maximize'" text rounded size="small" class="text-white!" aria-label="Pantalla completa" @click="alternarPantalla" />
        </div>
      </div>
    </div>

    <!-- Capítulos: solo se puede ir a los que ya se vieron -->
    <div v-if="video.capitulos.length" class="flex flex-wrap gap-2">
      <v-button
        v-for="c in video.capitulos"
        :key="c.segundo"
        :label="`${formato(c.segundo)} · ${c.titulo}`"
        size="small"
        severity="secondary"
        outlined
        :disabled="!revision && c.segundo > permitidoHasta"
        @click="irA(c.segundo)"
      />
    </div>
  </div>
</template>
