<script setup lang="ts">
// Gestor de videos de tutoriales (permiso Tutoriales.Administrar, Javier 22-dic-2026): carga del MP4,
// clasificador por perfil, capítulos, subtítulos, novedad y banco de preguntas.
import { computed, ref } from 'vue'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import type { AxiosError } from 'axios'
import { mensajeError, mensajeOk, pregunta } from '@/helper/mensajes'
import ReproductorTutorial from './ReproductorTutorial.vue'
import PreguntasVideo from './PreguntasVideo.vue'
import {
  deleteSubtitulos,
  deleteVideo,
  getGestion,
  postVideo,
  putVideo,
  subirSubtitulos,
  subirVideo,
  type Capitulo,
  type DatosVideo,
  type VideoGestion,
} from '../services/tutoriales'

const queryClient = useQueryClient()
const { data, isLoading, refetch } = useQuery({
  queryKey: ['gestionTutoriales'],
  queryFn: getGestion,
  // Mientras un video se procesa, se revisa cada 5 s
  refetchInterval: (q) => (q.state.data?.videos.some((v) => v.procesando) ? 5000 : false),
})

const nombrePerfil = (id: number) => data.value?.perfiles.find((p) => p.id === id)?.nombre ?? id
const mb = (b: number) => `${(b / 1024 / 1024).toFixed(1)} MB`
const gb = (b: number) => `${(b / 1024 / 1024 / 1024).toFixed(1)} GB`
const formato = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const espacioUsado = computed(() => (data.value?.videos ?? []).reduce((t, v) => t + Number(v.tamanoBytes || 0), 0))

const textoError = (e: unknown, def: string) => {
  const d = (e as AxiosError).response?.data as { errors?: { message: string }[]; mensaje?: string } | undefined
  return d?.errors?.[0]?.message || d?.mensaje || def
}

// ---------- Alta y edición ----------
interface Form extends DatosVideo {
  id: number | null
  capitulosTexto: string
}
const vacio = (): Form => ({
  id: null,
  titulo: '',
  descripcion: null,
  orden: (data.value?.videos.length ?? 0) + 1,
  esNovedad: false,
  obligatorio: true,
  permisoRequerido: null,
  activo: true,
  perfiles: [],
  capitulos: [],
  capitulosTexto: '',
})
const form = ref<Form>(vacio())
const editando = ref(false)
const guardando = ref(false)

// Capítulos: una línea por capítulo, "m:ss Título"
const capitulosATexto = (c: Capitulo[]) => c.map((x) => `${formato(x.segundo)} ${x.titulo}`).join('\n')
const textoACapitulos = (t: string): Capitulo[] =>
  t
    .split('\n')
    .map((l) => /^\s*(\d{1,3}):([0-5]\d)\s+(.+)$/.exec(l))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => ({ segundo: Number(m[1]) * 60 + Number(m[2]), titulo: m[3]!.trim().slice(0, 120) }))

const nuevo = () => {
  form.value = vacio()
  editando.value = true
}
const editar = (v: VideoGestion) => {
  form.value = {
    id: v.id,
    titulo: v.titulo,
    descripcion: v.descripcion,
    orden: v.orden,
    esNovedad: !!v.esNovedad,
    obligatorio: !!v.obligatorio,
    permisoRequerido: v.permisoRequerido,
    activo: !!v.activo,
    perfiles: [...v.perfiles],
    capitulos: v.capitulos,
    capitulosTexto: capitulosATexto(v.capitulos),
  }
  editando.value = true
}

const errorForm = computed(() => {
  const f = form.value
  if (!f.titulo.trim()) return 'Escribe el título.'
  if (!f.perfiles.length) return 'Elige al menos un perfil.'
  if (f.esNovedad && f.obligatorio && !f.permisoRequerido?.trim())
    return 'Una novedad obligatoria debe indicar la función (permiso) que se bloquea hasta ver el video.'
  if (f.permisoRequerido && !/^[A-Za-z0-9.]+$/.test(f.permisoRequerido.trim())) return 'El permiso solo lleva letras, números y puntos.'
  return ''
})

const guardar = async () => {
  if (errorForm.value) return
  guardando.value = true
  const f = form.value
  const datos: DatosVideo = {
    titulo: f.titulo.trim(),
    descripcion: f.descripcion?.trim() || null,
    orden: f.orden,
    esNovedad: f.esNovedad,
    obligatorio: f.obligatorio,
    permisoRequerido: f.permisoRequerido?.trim() || null,
    activo: f.activo,
    perfiles: f.perfiles,
    capitulos: textoACapitulos(f.capitulosTexto),
  }
  try {
    if (f.id) await putVideo(f.id, datos)
    else await postVideo(datos)
    mensajeOk('Video guardado')
    editando.value = false
    await refetch()
  } catch (e) {
    mensajeError(textoError(e, 'No se pudo guardar el video.'))
  } finally {
    guardando.value = false
  }
}

const eliminar = (v: VideoGestion) =>
  pregunta('¿Eliminar este video?', `"${v.titulo}" se borrará del servidor con sus preguntas.`).then(async () => {
    try {
      await deleteVideo(v.id)
      mensajeOk('Video eliminado')
      await refetch()
    } catch (e) {
      mensajeError(textoError(e, 'No se pudo eliminar el video.'))
    }
  })

// ---------- Carga del MP4 ----------
const subiendo = ref<number | null>(null)
const avance = ref(0)
const elegirArchivo = (v: VideoGestion, e: Event) => {
  const input = e.target as HTMLInputElement
  const archivo = input.files?.[0]
  input.value = ''
  if (!archivo) return
  if (!/\.mp4$/i.test(archivo.name)) return mensajeError('Elige un video .MP4.')
  if (archivo.size > 600 * 1024 * 1024) return mensajeError('El video pasa de 600 MB.')
  subiendo.value = v.id
  avance.value = 0
  subirVideo(v.id, archivo, (p) => (avance.value = p))
    .then(() => {
      mensajeOk('Video recibido. Se está procesando')
      return refetch()
    })
    .catch((err) => mensajeError(textoError(err, 'No se pudo subir el video.')))
    .finally(() => (subiendo.value = null))
}

const elegirSubtitulos = (v: VideoGestion, e: Event) => {
  const input = e.target as HTMLInputElement
  const archivo = input.files?.[0]
  input.value = ''
  if (!archivo) return
  if (!/\.(vtt|srt)$/i.test(archivo.name)) return mensajeError('Los subtítulos deben ser .VTT o .SRT.')
  subirSubtitulos(v.id, archivo)
    .then(() => {
      mensajeOk('Subtítulos guardados')
      return refetch()
    })
    .catch((err) => mensajeError(textoError(err, 'No se pudieron guardar los subtítulos.')))
}
const quitarSubtitulos = (v: VideoGestion) =>
  pregunta('¿Quitar los subtítulos?', v.titulo).then(() => deleteSubtitulos(v.id).then(() => refetch()))

// ---------- Vista previa y preguntas ----------
const previa = ref<VideoGestion | null>(null)
const preguntasDe = ref<VideoGestion | null>(null)
const videoPrevia = computed(() =>
  previa.value
    ? {
        id: previa.value.id,
        titulo: previa.value.titulo,
        descripcion: previa.value.descripcion,
        duracionSeg: previa.value.duracionSeg,
        esNovedad: !!previa.value.esNovedad,
        obligatorio: !!previa.value.obligatorio,
        subtitulos: previa.value.subtitulos,
        publicadoEn: previa.value.publicadoEn,
        capitulos: previa.value.capitulos,
        posicionSeg: 0,
        maxVistoSeg: previa.value.duracionSeg,
        completado: true,
        pendiente: false,
        novedadAprobada: false,
      }
    : null,
)
const alCerrarPreguntas = () => {
  preguntasDe.value = null
  queryClient.invalidateQueries({ queryKey: ['gestionTutoriales'] })
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <div v-if="data && !data.ffmpeg" class="rounded-md bg-amber-50 dark:bg-amber-950/40 p-3 text-sm!">
      Falta instalar ffmpeg en el servidor: los videos no se pueden procesar todavía.
    </div>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <span class="text-sm! text-neutral-500 dark:text-zinc-400">
        Videos: {{ mb(espacioUsado) }}<span v-if="data?.espacio"> · libre en el servidor: {{ gb(data.espacio.libreBytes) }}</span>
      </span>
      <v-button icon="pi pi-plus" label="Nuevo video" size="small" @click="nuevo" />
    </div>

    <v-datatable :value="data?.videos ?? []" :loading="isLoading" size="small" dataKey="id" stripedRows>
      <template #empty>Todavía no hay videos.</template>
      <v-column field="orden" header="#" style="width: 3rem" />
      <v-column header="Video">
        <template #body="{ data: v }">
          <div class="font-medium">{{ v.titulo }}</div>
          <div class="text-xs! text-neutral-500 dark:text-zinc-400">
            {{ v.esNovedad ? 'Novedad' : 'Inducción' }}{{ v.obligatorio ? ' obligatoria' : ' opcional' }}
            <span v-if="v.permisoRequerido"> · función {{ v.permisoRequerido }}</span>
          </div>
        </template>
      </v-column>
      <v-column header="Perfiles">
        <template #body="{ data: v }">
          <div class="flex flex-wrap gap-1">
            <v-tag v-for="p in v.perfiles" :key="p" :value="String(nombrePerfil(p))" severity="secondary" />
          </div>
        </template>
      </v-column>
      <v-column header="Archivo">
        <template #body="{ data: v }">
          <div v-if="subiendo === v.id" class="text-sm!">Subiendo {{ avance }} %</div>
          <v-tag v-else-if="v.procesando" value="Procesando" severity="info" />
          <span v-else-if="v.errorProceso" class="text-xs! text-red-600 dark:text-red-400">{{ v.errorProceso }}</span>
          <span v-else-if="v.tieneArchivo" class="text-xs!">{{ formato(v.duracionSeg) }} · {{ mb(v.tamanoBytes) }}{{ v.subtitulos ? ' · subtítulos' : '' }}</span>
          <v-tag v-else value="Sin video" severity="warn" />
        </template>
      </v-column>
      <v-column header="Preguntas" style="width: 6rem">
        <template #body="{ data: v }">{{ v.preguntas }}</template>
      </v-column>
      <v-column header="Estado" style="width: 6rem">
        <template #body="{ data: v }">
          <v-tag :value="v.activo ? 'Activo' : 'Inactivo'" :severity="v.activo ? 'success' : 'secondary'" />
        </template>
      </v-column>
      <v-column header="" style="width: 15rem">
        <template #body="{ data: v }">
          <div class="flex flex-wrap gap-1">
            <v-button icon="pi pi-pencil" text rounded size="small" aria-label="Editar" v-tooltip.top="'Editar'" @click="editar(v)" />
            <label class="p-button p-button-text p-button-rounded p-button-sm p-button-icon-only cursor-pointer" v-tooltip.top="'Subir video MP4'" :class="{ 'opacity-50 pointer-events-none': subiendo !== null || v.procesando }">
              <i class="pi pi-upload" aria-hidden="true"></i>
              <span class="sr-only">Subir video MP4</span>
              <input type="file" accept="video/mp4,.mp4" class="hidden" @change="elegirArchivo(v, $event)" />
            </label>
            <label class="p-button p-button-text p-button-rounded p-button-sm p-button-icon-only cursor-pointer" v-tooltip.top="'Subir subtítulos .VTT o .SRT'">
              <i class="pi pi-align-center" aria-hidden="true"></i>
              <span class="sr-only">Subir subtítulos</span>
              <input type="file" accept=".vtt,.srt" class="hidden" @change="elegirSubtitulos(v, $event)" />
            </label>
            <v-button v-if="v.subtitulos" icon="pi pi-times-circle" text rounded size="small" severity="secondary" aria-label="Quitar subtítulos" v-tooltip.top="'Quitar subtítulos'" @click="quitarSubtitulos(v)" />
            <v-button icon="pi pi-question-circle" text rounded size="small" aria-label="Preguntas" v-tooltip.top="'Banco de preguntas'" @click="preguntasDe = v" />
            <v-button icon="pi pi-eye" text rounded size="small" aria-label="Ver" v-tooltip.top="'Vista previa'" :disabled="!v.tieneArchivo" @click="previa = v" />
            <v-button icon="pi pi-trash" text rounded size="small" severity="danger" aria-label="Eliminar" v-tooltip.top="'Eliminar'" @click="eliminar(v)" />
          </div>
        </template>
      </v-column>
    </v-datatable>

    <!-- Alta / edición -->
    <v-dialog v-model:visible="editando" modal :header="form.id ? 'Modificar video' : 'Nuevo video'" :style="{ width: '46rem' }" :breakpoints="{ '960px': '95vw' }">
      <div class="flex flex-col gap-4">
        <div class="flex flex-col gap-1">
          <label for="tv-titulo" class="text-sm! font-medium">Título</label>
          <v-inputtext id="tv-titulo" v-model="form.titulo" maxlength="150" />
        </div>
        <div class="flex flex-col gap-1">
          <label for="tv-desc" class="text-sm! font-medium">Descripción (opcional)</label>
          <v-textarea id="tv-desc" v-model="form.descripcion" rows="2" maxlength="500" autoResize />
        </div>
        <div class="flex flex-col gap-1">
          <label for="tv-perfiles" class="text-sm! font-medium">Perfiles que lo verán</label>
          <v-multiselect inputId="tv-perfiles" v-model="form.perfiles" :options="data?.perfiles ?? []" optionLabel="nombre" optionValue="id" display="chip" placeholder="Elige los perfiles" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div class="flex flex-col gap-1">
            <label for="tv-orden" class="text-sm! font-medium">Orden</label>
            <v-inputnumber inputId="tv-orden" v-model="form.orden" :min="0" :max="9999" />
          </div>
          <div class="flex items-center gap-2 pb-2">
            <v-toggleswitch inputId="tv-novedad" v-model="form.esNovedad" />
            <label for="tv-novedad" class="text-sm!">Es novedad</label>
          </div>
          <div class="flex items-center gap-2 pb-2">
            <v-toggleswitch inputId="tv-obligatorio" v-model="form.obligatorio" />
            <label for="tv-obligatorio" class="text-sm!">Obligatorio</label>
          </div>
        </div>
        <div class="flex flex-col gap-1">
          <label for="tv-permiso" class="text-sm! font-medium">Función (permiso) del video</label>
          <v-inputtext id="tv-permiso" v-model="form.permisoRequerido" maxlength="100" placeholder="Ejemplo: BuscadorCapacitaciones.Ver" />
          <small class="text-neutral-500 dark:text-zinc-400">
            Solo lo ve quien tiene ese permiso. En una novedad obligatoria, es la función que se bloquea hasta ver el video y aprobar sus preguntas.
          </small>
        </div>
        <div class="flex flex-col gap-1">
          <label for="tv-caps" class="text-sm! font-medium">Capítulos (uno por renglón: minuto y título)</label>
          <v-textarea id="tv-caps" v-model="form.capitulosTexto" rows="4" placeholder="0:00 Introducción&#10;1:20 Filtros" />
        </div>
        <div class="flex items-center gap-2">
          <v-toggleswitch inputId="tv-activo" v-model="form.activo" />
          <label for="tv-activo" class="text-sm!">Activo</label>
        </div>
        <small v-if="errorForm" class="text-red-600 dark:text-red-400">{{ errorForm }}</small>
        <div class="flex justify-end gap-2">
          <v-button label="Cancelar" severity="secondary" text @click="editando = false" />
          <v-button label="Guardar" icon="pi pi-check" :disabled="!!errorForm" :loading="guardando" @click="guardar" />
        </div>
      </div>
    </v-dialog>

    <v-dialog :visible="!!previa" modal :header="previa?.titulo" :style="{ width: '60rem' }" :breakpoints="{ '960px': '95vw' }" @update:visible="(v: boolean) => !v && (previa = null)">
      <ReproductorTutorial v-if="videoPrevia" :key="videoPrevia.id" :video="videoPrevia" revision />
    </v-dialog>

    <v-dialog :visible="!!preguntasDe" modal :header="`Preguntas: ${preguntasDe?.titulo ?? ''}`" :style="{ width: '52rem' }" :breakpoints="{ '960px': '95vw' }" @update:visible="(v: boolean) => !v && alCerrarPreguntas()">
      <PreguntasVideo v-if="preguntasDe" :video-id="preguntasDe.id" />
    </v-dialog>
  </div>
</template>
