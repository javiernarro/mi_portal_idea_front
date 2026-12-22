<script setup lang="ts">
// Gestor de videos de tutoriales (permiso Tutoriales.Administrar, Javier 22-dic-2026): carga del MP4,
// clasificador por perfil, capítulos, subtítulos, novedad y banco de preguntas.
// Mismo estilo que Empleados y Agentes capacitadores (Javier, 22-dic-2026): tabla con líneas, botones sólidos.
import { computed, ref } from 'vue'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { FilterMatchMode } from '@primevue/core/api'
import type { AxiosError } from 'axios'
import { mensajeError, mensajeOk, pregunta } from '@/helper/mensajes'
import { avanzarPaso, iniciarPasos, terminarPasos } from '@/helper/pasos'
import useDatos from '@/composables/useDatos'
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
const { activo: opcionesActivo } = useDatos()
const { data, isLoading, refetch } = useQuery({
  queryKey: ['gestionTutoriales'],
  queryFn: getGestion,
  // Mientras un video se procesa, se revisa cada 5 s
  refetchInterval: (q) => (q.state.data?.videos.some((v) => v.procesando) ? 5000 : false),
})

const filters = ref({ global: { value: null as string | null, matchMode: FilterMatchMode.CONTAINS } })
const opcionesTipo = [
  { item: 'Inducción', value: false },
  { item: 'Novedad', value: true },
]
const opcionesSiNo = [
  { item: 'Si', value: true },
  { item: 'No', value: false },
]

const nombrePerfil = (id: number) => data.value?.perfiles.find((p) => p.id === id)?.nombre ?? String(id)
const mb = (b: number) => `${(b / 1024 / 1024).toFixed(1)} MB`
const gb = (b: number) => `${(b / 1024 / 1024 / 1024).toFixed(1)} GB`
const formato = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const espacioUsado = computed(() => (data.value?.videos ?? []).reduce((t, v) => t + Number(v.tamanoBytes || 0), 0))
const filas = computed(() =>
  (data.value?.videos ?? []).map((v) => ({ ...v, perfilesTexto: v.perfiles.map(nombrePerfil).join(', ') })),
)

const textoError = (e: unknown, def: string) => {
  const d = (e as AxiosError).response?.data as { errors?: { message: string }[]; mensaje?: string } | undefined
  return d?.errors?.[0]?.message || d?.mensaje || def
}

// ---------- Crear y modificar ----------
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
const intentoGuardar = ref(false)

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
  intentoGuardar.value = false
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
  intentoGuardar.value = false
  editando.value = true
}

const errores = computed(() => {
  const f = form.value
  const e: Record<string, string> = {}
  if (!f.titulo.trim()) e.titulo = 'El título es obligatorio'
  if (!f.perfiles.length) e.perfiles = 'Elige al menos un perfil'
  if (f.esNovedad && f.obligatorio && !f.permisoRequerido?.trim())
    e.permiso = 'Una novedad obligatoria debe indicar la función (permiso) que se bloquea'
  else if (f.permisoRequerido && !/^[A-Za-z0-9.]+$/.test(f.permisoRequerido.trim()))
    e.permiso = 'El permiso solo lleva letras, números y puntos'
  return e
})

const guardar = async () => {
  intentoGuardar.value = true
  if (Object.keys(errores.value).length) return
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
  pregunta('¿Estás seguro?', `"${v.titulo}" se borrará del servidor con sus preguntas. No podrás revertir esto.`).then(
    async () => {
      try {
        await deleteVideo(v.id)
        mensajeOk('Video eliminado')
        await refetch()
      } catch (e) {
        mensajeError(textoError(e, 'No se pudo eliminar el video.'))
      }
    },
  )

// ---------- Archivos del video (MP4 y subtítulos) ----------
const archivosDe = ref<VideoGestion | null>(null)
const mp4 = ref<File | null>(null)
const subtitulos = ref<File | null>(null)
const selectorMp4 = ref(0)
const selectorSub = ref(0)
const subiendo = ref(false)

const abrirArchivos = (v: VideoGestion) => {
  archivosDe.value = v
  mp4.value = null
  subtitulos.value = null
  selectorMp4.value++
  selectorSub.value++
}
const elegirMp4 = (e: { files: File[] }) => {
  const archivo = e.files?.[0]
  mp4.value = null
  if (!archivo) return
  if (!/\.mp4$/i.test(archivo.name)) return mensajeError('Elige un video .MP4.')
  if (archivo.size > 600 * 1024 * 1024) return mensajeError('El video pasa de 600 MB.')
  mp4.value = archivo
}
const elegirSubtitulos = (e: { files: File[] }) => {
  const archivo = e.files?.[0]
  subtitulos.value = null
  if (!archivo) return
  if (!/\.(vtt|srt)$/i.test(archivo.name)) return mensajeError('Los subtítulos deben ser .VTT o .SRT.')
  subtitulos.value = archivo
}

const guardarArchivos = async () => {
  const v = archivosDe.value
  if (!v || (!mp4.value && !subtitulos.value)) return
  subiendo.value = true
  try {
    if (mp4.value) {
      iniciarPasos('Subiendo video', ['Enviando el video al servidor', 'Preparando el video protegido'], v.titulo)
      await subirVideo(v.id, mp4.value, (p) => avanzarPaso(0, `${p} %`, p))
      avanzarPaso(1)
    }
    if (subtitulos.value) await subirSubtitulos(v.id, subtitulos.value)
    terminarPasos()
    mensajeOk(mp4.value ? 'Video recibido. Se está procesando' : 'Subtítulos guardados')
    archivosDe.value = null
    await refetch()
  } catch (err) {
    terminarPasos()
    mensajeError(textoError(err, 'No se pudo subir el archivo.'))
  } finally {
    subiendo.value = false
  }
}
const quitarSubtitulos = (v: VideoGestion) =>
  pregunta('¿Estás seguro?', `Se quitarán los subtítulos de "${v.titulo}".`).then(async () => {
    await deleteSubtitulos(v.id)
    await refetch()
    if (archivosDe.value) archivosDe.value = { ...archivosDe.value, subtitulos: false }
  })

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
  <v-datatable
    :value="filas"
    showGridlines
    size="small"
    class="p-datatable-sm"
    responsiveLayout="scroll"
    rowHover
    v-model:filters="filters"
    :globalFilterFields="['titulo', 'perfilesTexto', 'permisoRequerido']"
    paginator
    :rows="20"
    :rowsPerPageOptions="[20, 40, 60]"
    :loading="isLoading"
    dataKey="id"
  >
    <template #header>
      <div class="flex flex-wrap justify-between items-center gap-3">
        <v-iconfield>
          <v-inputicon>
            <i class="pi pi-search" />
          </v-inputicon>
          <v-inputtext v-model="filters['global'].value" placeholder="Buscar..." />
        </v-iconfield>
        <div class="flex items-center gap-3">
          <span v-if="data && !data.ffmpeg" class="text-red-500">Falta instalar ffmpeg en el servidor.</span>
          <span class="text-sm">
            Videos: {{ mb(espacioUsado) }}<span v-if="data?.espacio"> · Libre: {{ gb(data.espacio.libreBytes) }}</span>
          </span>
          <v-button icon="pi pi-plus" label="Crear video" size="small" @click="nuevo" />
        </div>
      </div>
    </template>

    <template #empty> No se encontraron datos. </template>
    <template #loading>
      <div class="flex flex-col items-center justify-center">
        <v-progressspinner />
        <span class="text-3xl! text-white">Cargando datos...</span>
      </div>
    </template>

    <v-column field="orden" header="Orden" sortable />
    <v-column field="titulo" header="Título" sortable />
    <v-column field="esNovedad" header="Tipo" sortable>
      <template #body="{ data: v }">
        <v-tag class="w-full" :severity="v.esNovedad ? 'warn' : ''" :value="v.esNovedad ? 'Novedad' : 'Inducción'" />
      </template>
    </v-column>
    <v-column field="obligatorio" header="Obligatorio" sortable>
      <template #body="{ data: v }">
        <v-tag class="w-full" :severity="v.obligatorio ? 'success' : 'warn'" :value="v.obligatorio ? 'Si' : 'No'" />
      </template>
    </v-column>
    <v-column field="perfilesTexto" header="Perfiles" sortable />
    <v-column field="permisoRequerido" header="Función" sortable>
      <template #body="{ data: v }"><span class="break-all">{{ v.permisoRequerido }}</span></template>
    </v-column>
    <v-column header="Archivo">
      <template #body="{ data: v }">
        <v-tag v-if="v.procesando" class="w-full" severity="info" value="Procesando" />
        <v-tag v-else-if="v.errorProceso" class="w-full" severity="danger" value="Error" v-tooltip.top="v.errorProceso" />
        <span v-else-if="v.tieneArchivo" class="whitespace-nowrap">
          {{ formato(v.duracionSeg) }} · {{ mb(v.tamanoBytes) }}<br />{{ v.subtitulos ? 'Con subtítulos' : 'Sin subtítulos' }}
        </span>
        <v-tag v-else class="w-full" severity="danger" value="Sin video" />
      </template>
    </v-column>
    <v-column field="preguntas" header="Preguntas" sortable />
    <v-column field="activo" header="Estatus" sortable>
      <template #body="{ data: v }">
        <v-tag class="w-full" :severity="v.activo ? 'success' : 'danger'" :value="v.activo ? 'Activo' : 'Desactivado'" />
      </template>
    </v-column>

    <v-column header="Acciones">
      <template #body="{ data: v }">
        <div class="flex gap-2 justify-center whitespace-nowrap">
          <v-button icon="pi pi-pencil" severity="warn" size="small" v-tooltip.top="'Modificar video'" @click="editar(v)" />
          <v-button
            icon="pi pi-upload"
            size="small"
            v-tooltip.top="'Video y subtítulos'"
            :disabled="v.procesando"
            @click="abrirArchivos(v)"
          />
          <v-button icon="pi pi-question-circle" severity="help" size="small" v-tooltip.top="'Preguntas'" @click="preguntasDe = v" />
          <v-button
            icon="pi pi-eye"
            severity="info"
            size="small"
            v-tooltip.top="'Vista previa'"
            :disabled="!v.tieneArchivo"
            @click="previa = v"
          />
          <v-button icon="pi pi-trash" severity="danger" size="small" v-tooltip.top="'Eliminar video'" @click="eliminar(v)" />
        </div>
      </template>
    </v-column>
  </v-datatable>

  <!-- Crear / modificar -->
  <v-dialog v-model:visible="editando" :style="{ width: '60%' }" :header="form.id ? 'Modificar video' : 'Crear video'" :modal="true">
    <form class="grid grid-cols-1 gap-3" @submit.prevent="guardar">
      <div>
        <label for="tv-titulo">Título</label>
        <v-inputtext id="tv-titulo" fluid v-model="form.titulo" maxlength="150" :invalid="intentoGuardar && !!errores.titulo" />
        <span v-if="intentoGuardar && errores.titulo" class="text-red-500">{{ errores.titulo }}</span>
      </div>
      <div>
        <label for="tv-desc">Descripción</label>
        <v-textarea id="tv-desc" fluid v-model="form.descripcion" rows="2" maxlength="500" autoResize />
      </div>
      <div>
        <label for="tv-perfiles">Perfiles</label>
        <v-multiselect
          inputId="tv-perfiles"
          fluid
          v-model="form.perfiles"
          :options="data?.perfiles ?? []"
          optionLabel="nombre"
          optionValue="id"
          :invalid="intentoGuardar && !!errores.perfiles"
        />
        <span v-if="intentoGuardar && errores.perfiles" class="text-red-500">{{ errores.perfiles }}</span>
      </div>
      <div class="grid grid-cols-4 gap-3">
        <div>
          <label for="tv-tipo">Tipo</label>
          <v-select inputId="tv-tipo" fluid v-model="form.esNovedad" :options="opcionesTipo" optionLabel="item" optionValue="value" />
        </div>
        <div>
          <label for="tv-obligatorio">Obligatorio</label>
          <v-select inputId="tv-obligatorio" fluid v-model="form.obligatorio" :options="opcionesSiNo" optionLabel="item" optionValue="value" />
        </div>
        <div>
          <label for="tv-orden">Orden</label>
          <v-inputnumber inputId="tv-orden" fluid v-model="form.orden" :min="0" :max="9999" />
        </div>
        <div>
          <label for="tv-activo">Estatus</label>
          <v-select inputId="tv-activo" fluid v-model="form.activo" :options="opcionesActivo" optionLabel="item" optionValue="value" />
        </div>
      </div>
      <div>
        <label for="tv-permiso">Función (permiso)</label>
        <v-inputtext
          id="tv-permiso"
          fluid
          v-model="form.permisoRequerido"
          maxlength="100"
          placeholder="Ejemplo: BuscadorCapacitaciones.Ver"
          :invalid="intentoGuardar && !!errores.permiso"
        />
        <span v-if="intentoGuardar && errores.permiso" class="text-red-500">{{ errores.permiso }}</span>
        <small v-else class="block">
          Solo lo ve quien tiene ese permiso. En una novedad obligatoria es la función que se bloquea hasta ver el video y
          aprobar sus preguntas.
        </small>
      </div>
      <div>
        <label for="tv-caps">Capítulos (uno por renglón: minuto y título)</label>
        <v-textarea id="tv-caps" fluid v-model="form.capitulosTexto" rows="3" placeholder="0:00 Introducción&#10;1:20 Filtros" />
      </div>
      <div class="flex justify-end gap-3">
        <v-button icon="pi pi-times" label="Cancelar" severity="danger" size="small" text @click="editando = false" />
        <v-button icon="pi pi-save" label="Guardar" size="small" type="submit" :loading="guardando" />
      </div>
    </form>
  </v-dialog>

  <!-- Video y subtítulos -->
  <v-dialog
    :visible="!!archivosDe"
    :style="{ width: '40%' }"
    :header="`Video y subtítulos: ${archivosDe?.titulo ?? ''}`"
    :modal="true"
    @update:visible="(v: boolean) => !v && !subiendo && (archivosDe = null)"
  >
    <div v-if="archivosDe" class="grid grid-cols-1 gap-3">
      <div>
        <label>Video MP4 (máximo 600 MB)</label>
        <p v-if="archivosDe.tieneArchivo" class="m-0 text-sm">
          Actual: {{ formato(archivosDe.duracionSeg) }} · {{ mb(archivosDe.tamanoBytes) }}. Si subes otro, lo reemplaza.
        </p>
        <v-fileupload
          :key="selectorMp4"
          mode="basic"
          chooseLabel="Seleccionar video"
          accept="video/mp4,.mp4"
          :auto="false"
          customUpload
          @select="elegirMp4"
        />
      </div>
      <div>
        <label>Subtítulos .VTT o .SRT</label>
        <div class="flex items-center gap-3">
          <v-fileupload
            :key="selectorSub"
            mode="basic"
            chooseLabel="Seleccionar archivo"
            accept=".vtt,.srt"
            :auto="false"
            customUpload
            @select="elegirSubtitulos"
          />
          <v-button
            v-if="archivosDe.subtitulos"
            icon="pi pi-trash"
            label="Quitar subtítulos"
            severity="danger"
            size="small"
            text
            @click="quitarSubtitulos(archivosDe)"
          />
        </div>
      </div>
      <div class="flex justify-end gap-3">
        <v-button icon="pi pi-times" label="Cancelar" severity="danger" size="small" text :disabled="subiendo" @click="archivosDe = null" />
        <v-button icon="pi pi-save" label="Guardar" size="small" :loading="subiendo" :disabled="!mp4 && !subtitulos" @click="guardarArchivos" />
      </div>
    </div>
  </v-dialog>

  <v-dialog
    :visible="!!previa"
    :style="{ width: '60%' }"
    :header="previa?.titulo"
    :modal="true"
    @update:visible="(v: boolean) => !v && (previa = null)"
  >
    <ReproductorTutorial v-if="videoPrevia" :key="videoPrevia.id" :video="videoPrevia" revision />
  </v-dialog>

  <v-dialog
    :visible="!!preguntasDe"
    :style="{ width: '60%' }"
    :header="`Preguntas: ${preguntasDe?.titulo ?? ''}`"
    :modal="true"
    @update:visible="(v: boolean) => !v && alCerrarPreguntas()"
  >
    <PreguntasVideo v-if="preguntasDe" :video-id="preguntasDe.id" />
  </v-dialog>
</template>

<style scoped></style>
