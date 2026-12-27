<script setup lang="ts">
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EstadoPunto from '@/components/comunes/EstadoPunto.vue'
// Gestor de videos de tutoriales (permiso Tutoriales.Administrar, Javier 22-dic-2026): carga del MP4,
// clasificador por perfil, capítulos, subtítulos, novedad y banco de preguntas.
// Mismo estilo que Empleados y Agentes capacitadores (Javier, 22-dic-2026): tabla con líneas, botones sólidos.
import { computed, ref } from 'vue'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { FilterMatchMode } from '@primevue/core/api'
import type { AxiosError } from 'axios'
import { mensajeError, mensajeOk, pedirPassword, pregunta } from '@/helper/mensajes'
import { avanzarPaso, iniciarPasos, terminarPasos } from '@/helper/pasos'
import useDatos from '@/composables/useDatos'
import ReproductorTutorial from './ReproductorTutorial.vue'
import PreguntasVideo from './PreguntasVideo.vue'
import { getModulos } from '@/components/perfil/services/modulo'
import {
  deleteSubtitulos,
  deleteVideo,
  getGestion,
  postVideo,
  putVideo,
  subirSubtitulos,
  revisarVideo,
  subirVideo,
  TEXTO_LIMITES_VIDEO,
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

// Función (permiso): lista con buscador de los permisos que ya existen (Refero 6.3.2). Si quien administra no
// puede ver Perfiles, se queda el campo de texto de antes.
const { data: modulos, isError: sinModulos } = useQuery({
  queryKey: ['modulosPermisos'],
  queryFn: getModulos,
  retry: false,
})
const opcionesPermiso = computed(() =>
  (modulos.value ?? []).flatMap((m) =>
    m.permisos.map((p) => ({
      nombre: p.nombre,
      etiqueta: `${p.nombre} · ${p.descripcion ?? ''}`.trim(),
    })),
  ),
)

// Espacio: barrita de lo que ocupan los videos contra lo libre del disco
const porcentajeEspacio = computed(() => {
  const libre = Number(data.value?.espacio?.libreBytes ?? 0)
  const usado = espacioUsado.value
  return usado + libre ? Math.max(1, Math.round((usado * 100) / (usado + libre))) : 0
})

const filters = ref({
  global: { value: null as string | null, matchMode: FilterMatchMode.CONTAINS },
})
const opcionesTipo = [
  { item: 'Inducción', value: false },
  { item: 'Novedad', value: true },
]
const opcionesSiNo = [
  { item: 'Si', value: true },
  { item: 'No', value: false },
]

const nombrePerfil = (id: number) =>
  data.value?.perfiles.find((p) => p.id === id)?.nombre ?? String(id)
const mb = (b: number) => `${(b / 1024 / 1024).toFixed(1)} MB`
const gb = (b: number) => `${(b / 1024 / 1024 / 1024).toFixed(1)} GB`
const formato = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const espacioUsado = computed(() =>
  (data.value?.videos ?? []).reduce((t, v) => t + Number(v.tamanoBytes || 0), 0),
)
const filas = computed(() =>
  (data.value?.videos ?? []).map((v) => ({
    ...v,
    perfilesTexto: v.perfiles.map(nombrePerfil).join(', '),
  })),
)

const listoPara = (v: VideoGestion) => [
  { texto: 'Video', ok: !!v.tieneArchivo && !v.procesando && !v.errorProceso },
  { texto: 'Subtítulos', ok: !!v.subtitulos },
  {
    texto: v.preguntas
      ? `${v.preguntas} ${v.preguntas === 1 ? 'pregunta' : 'preguntas'}`
      : 'Sin preguntas',
    ok: !!v.preguntas,
  },
]

const textoError = (e: unknown, def: string) => {
  const d = (e as AxiosError).response?.data as
    | { errors?: { message: string }[]; mensaje?: string }
    | undefined
  return d?.errors?.[0]?.message || d?.mensaje || def
}

// ---------- Crear y modificar ----------
interface Renglon {
  tiempo: string
  titulo: string
}
interface Form extends DatosVideo {
  id: number | null
  renglones: Renglon[]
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
  renglones: [],
})
const form = ref<Form>(vacio())
const editando = ref(false)
const guardando = ref(false)
const intentoGuardar = ref(false)

// Capítulos como renglones: minuto (m:ss) y título (Refero 6.3.4)
const TIEMPO = /^\s*(\d{1,3}):([0-5]\d)\s*$/
const capitulosARenglones = (c: Capitulo[]): Renglon[] =>
  c.map((x) => ({ tiempo: formato(x.segundo), titulo: x.titulo }))
const renglonesACapitulos = (r: Renglon[]): Capitulo[] =>
  r
    .filter((x) => x.titulo.trim() && TIEMPO.test(x.tiempo))
    .map((x) => {
      const m = TIEMPO.exec(x.tiempo)!
      return { segundo: Number(m[1]) * 60 + Number(m[2]), titulo: x.titulo.trim().slice(0, 120) }
    })
    .sort((a, b) => a.segundo - b.segundo)
const agregarCapitulo = () => form.value.renglones.push({ tiempo: '', titulo: '' })
const quitarCapitulo = (i: number) => form.value.renglones.splice(i, 1)

// Video en el mismo paso (Refero 6.3.3): se elige aquí y se sube al guardar con los pasos de siempre
const mp4Form = ref<File | null>(null)
const arrastrando = ref(false)
const validarMp4 = async (archivo?: File | null) => {
  if (!archivo) return null
  const problema = await revisarVideo(archivo)
  if (problema) return (mensajeError(problema), null)
  return archivo
}
const elegirMp4Form = async (e: Event) => {
  const input = e.target as HTMLInputElement
  const archivo = input.files?.[0]
  input.value = ''
  mp4Form.value = (await validarMp4(archivo)) ?? mp4Form.value
}
const soltarMp4 = async (e: DragEvent) => {
  arrastrando.value = false
  mp4Form.value = (await validarMp4(e.dataTransfer?.files?.[0])) ?? mp4Form.value
}

/** Contraseña de la cuenta antes de subir cada video (Javier, 26-dic-2026). */
const passwordParaSubir = () =>
  pedirPassword('Confirma con tu contraseña', 'Por seguridad, cada video que subas se confirma con la contraseña de tu cuenta.')

const nuevo = () => {
  form.value = vacio()
  intentoGuardar.value = false
  mp4Form.value = null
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
    renglones: capitulosARenglones(v.capitulos),
  }
  intentoGuardar.value = false
  mp4Form.value = null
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
  if (
    f.renglones.some(
      (r) => (r.tiempo.trim() || r.titulo.trim()) && (!TIEMPO.test(r.tiempo) || !r.titulo.trim()),
    )
  )
    e.capitulos = 'Cada capítulo lleva minuto (ejemplo 1:20) y título'
  return e
})

const guardar = async () => {
  intentoGuardar.value = true
  if (Object.keys(errores.value).length) return
  // Con video elegido se pide la contraseña antes de guardar nada; si se cancela, no se guarda.
  const password = mp4Form.value ? await passwordParaSubir() : null
  if (mp4Form.value && !password) return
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
    capitulos: renglonesACapitulos(f.renglones),
  }
  let guardado = false
  try {
    let id = f.id
    if (id) await putVideo(id, datos)
    else id = (await postVideo(datos)).id
    guardado = true
    if (mp4Form.value) {
      iniciarPasos(
        'Subiendo video',
        ['Enviando el video al servidor', 'Preparando el video protegido'],
        datos.titulo,
      )
      await subirVideo(id, mp4Form.value, password!, (p) => avanzarPaso(0, '', p))
      avanzarPaso(1)
      terminarPasos()
    }
    mensajeOk(mp4Form.value ? 'Video guardado. Se está procesando' : 'Video guardado')
    editando.value = false
    await refetch()
  } catch (e) {
    terminarPasos()
    if (guardado) {
      // Los datos sí quedaron; solo falló el archivo (se puede reintentar con el botón de subir)
      editando.value = false
      await refetch()
    }
    mensajeError(
      textoError(
        e,
        guardado
          ? 'El video se guardó, pero no se pudo subir el archivo.'
          : 'No se pudo guardar el video.',
      ),
    )
  } finally {
    guardando.value = false
  }
}

const eliminar = (v: VideoGestion) =>
  pregunta(
    '¿Estás seguro?',
    `"${v.titulo}" se borrará del servidor con sus preguntas. No podrás revertir esto.`,
  ).then(async () => {
    try {
      await deleteVideo(v.id)
      mensajeOk('Video eliminado')
      await refetch()
    } catch (e) {
      mensajeError(textoError(e, 'No se pudo eliminar el video.'))
    }
  })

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
const elegirMp4 = async (e: { files: File[] }) => {
  mp4.value = await validarMp4(e.files?.[0])
}
const elegirSubtitulos = (e: { files: File[] }) => {
  const archivo = e.files?.[0]
  subtitulos.value = null
  if (!archivo) return
  if (!/\.(vtt|srt)$/i.test(archivo.name))
    return mensajeError('Los subtítulos deben ser .VTT o .SRT.')
  subtitulos.value = archivo
}

const guardarArchivos = async () => {
  const v = archivosDe.value
  if (!v || (!mp4.value && !subtitulos.value)) return
  const password = mp4.value ? await passwordParaSubir() : null
  if (mp4.value && !password) return
  subiendo.value = true
  try {
    if (mp4.value) {
      iniciarPasos(
        'Subiendo video',
        ['Enviando el video al servidor', 'Preparando el video protegido'],
        v.titulo,
      )
      await subirVideo(v.id, mp4.value, password!, (p) => avanzarPaso(0, '', p))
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
    :rows="FILAS_POR_PAGINA"
    :rowsPerPageOptions="OPCIONES_FILAS"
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
          <span v-if="data && !data.ffmpeg" class="text-red-500"
            >Falta instalar ffmpeg en el servidor.</span
          >
          <div class="w-56 whitespace-nowrap" v-tooltip.top="'Espacio que ocupan los videos en el servidor'">
            <div class="flex justify-between text-xs! text-neutral-500 dark:text-zinc-400">
              <span>Videos {{ mb(espacioUsado) }}</span>
              <span v-if="data?.espacio">Libre {{ gb(data.espacio.libreBytes) }}</span>
            </div>
            <div class="h-1 mt-1 rounded-full bg-neutral-200 dark:bg-zinc-700">
              <div
                class="h-full rounded-full bg-[#283d98] dark:bg-[#8ea0f0]"
                :style="{ width: porcentajeEspacio + '%' }"
              ></div>
            </div>
          </div>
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

    <v-column field="orden" header="#" sortable />
    <v-column field="titulo" header="Título" sortable>
      <template #body="{ data: v }"
        ><span class="font-semibold">{{ v.titulo }}</span></template
      >
    </v-column>
    <!-- Tipo con punto de color y Obligatorio/Opcional debajo (Refero 6.2.2) -->
    <v-column field="esNovedad" header="Tipo" sortable>
      <template #body="{ data: v }">
        <div class="flex items-center gap-1.5 whitespace-nowrap">
          <span
            class="w-2 h-2 rounded-full"
            :class="
              v.esNovedad ? 'bg-purple-500 dark:bg-purple-400' : 'bg-[#283d98] dark:bg-[#8ea0f0]'
            "
          ></span>
          {{ v.esNovedad ? 'Novedad' : 'Inducción' }}
        </div>
        <div class="text-xs! text-neutral-500 dark:text-zinc-400 ml-3.5">
          {{ v.obligatorio ? 'Obligatorio' : 'Opcional' }}
        </div>
      </template>
    </v-column>
    <v-column field="perfilesTexto" header="Perfiles" sortable>
      <template #body="{ data: v }">
        {{ v.perfilesTexto }}
        <div
          v-if="v.permisoRequerido"
          class="text-xs! text-neutral-500 dark:text-zinc-400 break-all"
        >
          Función: {{ v.permisoRequerido }}
        </div>
      </template>
    </v-column>
    <v-column header="Archivo">
      <template #body="{ data: v }">
        <v-tag v-if="v.procesando" class="w-full" severity="info" value="Procesando" />
        <v-tag
          v-else-if="v.errorProceso"
          class="w-full"
          severity="danger"
          value="Error"
          v-tooltip.top="v.errorProceso"
        />
        <span v-else-if="v.tieneArchivo" class="whitespace-nowrap"
          >{{ formato(v.duracionSeg) }} · {{ mb(v.tamanoBytes) }}</span
        >
        <v-tag v-else class="w-full" severity="danger" value="Sin video" />
      </template>
    </v-column>
    <!-- Qué le falta al video antes de activarlo (Refero 6.2.1) -->
    <v-column field="preguntas" header="Listo para usar" sortable>
      <template #body="{ data: v }">
        <div class="inline-grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 whitespace-nowrap text-sm">
          <span
            v-for="r in listoPara(v)"
            :key="r.texto"
            class="flex items-center gap-1"
            :class="r.ok ? '' : 'text-orange-600 dark:text-orange-400'"
          >
            <i
              class="pi text-xs!"
              :class="
                r.ok ? 'pi-check text-green-600 dark:text-green-400' : 'pi-exclamation-circle'
              "
            ></i>
            {{ r.texto }}
          </span>
        </div>
      </template>
    </v-column>
    <v-column field="activo" header="Estatus" sortable>
      <template #body="{ data: v }">
        <EstadoPunto :valor="v.activo" si="Activo" no="Desactivado" />
      </template>
    </v-column>

    <v-column header="Acciones">
      <template #body="{ data: v }">
        <div class="flex gap-2 justify-center whitespace-nowrap">
          <v-button
            icon="pi pi-pencil"
            severity="warn"
            size="small"
            v-tooltip.top="'Modificar video'"
            @click="editar(v)"
          />
          <v-button
            icon="pi pi-upload"
            size="small"
            v-tooltip.top="'Video y subtítulos'"
            :disabled="v.procesando"
            @click="abrirArchivos(v)"
          />
          <v-button
            icon="pi pi-question-circle"
            severity="help"
            size="small"
            v-tooltip.top="'Preguntas'"
            @click="preguntasDe = v"
          />
          <v-button
            icon="pi pi-eye"
            severity="info"
            size="small"
            v-tooltip.top="'Vista previa'"
            :disabled="!v.tieneArchivo"
            @click="previa = v"
          />
          <v-button
            icon="pi pi-trash"
            severity="danger"
            size="small"
            v-tooltip.top="'Eliminar video'"
            @click="eliminar(v)"
          />
        </div>
      </template>
    </v-column>
  </v-datatable>

  <!-- Crear / modificar -->
  <v-dialog
    v-model:visible="editando"
    :style="{ width: 'min(60rem, 94vw)' }"
    :header="form.id ? 'Modificar video' : 'Crear video'"
    :modal="true"
  >
    <form class="grid grid-cols-1 gap-5" @submit.prevent="guardar">
      <section>
        <h3 class="seccion-form-titulo">Datos del video</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3">
          <div>
            <label for="tv-titulo">Título</label>
            <v-inputtext
              id="tv-titulo"
              fluid
              v-model="form.titulo"
              maxlength="150"
              :invalid="intentoGuardar && !!errores.titulo"
            />
            <span v-if="intentoGuardar && errores.titulo" class="text-red-500">{{
              errores.titulo
            }}</span>
          </div>
          <div>
            <label for="tv-tipo">Tipo</label>
            <v-select
              inputId="tv-tipo"
              fluid
              v-model="form.esNovedad"
              :options="opcionesTipo"
              optionLabel="item"
              optionValue="value"
            />
          </div>
          <div class="md:col-span-2">
            <label for="tv-desc">Descripción</label>
            <v-textarea
              id="tv-desc"
              fluid
              v-model="form.descripcion"
              rows="2"
              maxlength="500"
              autoResize
            />
          </div>
        </div>
      </section>

      <section>
        <h3 class="seccion-form-titulo">Quién lo ve</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3">
          <div>
            <label for="tv-perfiles">Perfiles</label>
            <v-multiselect
              inputId="tv-perfiles"
              fluid
              display="chip"
              v-model="form.perfiles"
              :options="data?.perfiles ?? []"
              optionLabel="nombre"
              optionValue="id"
              :invalid="intentoGuardar && !!errores.perfiles"
            />
            <span v-if="intentoGuardar && errores.perfiles" class="text-red-500">{{
              errores.perfiles
            }}</span>
          </div>
          <div>
            <label for="tv-permiso">Función (permiso)</label>
            <v-select
              v-if="!sinModulos"
              inputId="tv-permiso"
              fluid
              filter
              showClear
              v-model="form.permisoRequerido"
              :options="opcionesPermiso"
              optionLabel="etiqueta"
              optionValue="nombre"
              placeholder="Sin función (lo ven todos los del perfil)"
              emptyFilterMessage="No se encontraron permisos"
              :invalid="intentoGuardar && !!errores.permiso"
            />
            <v-inputtext
              v-else
              id="tv-permiso"
              fluid
              v-model="form.permisoRequerido"
              maxlength="100"
              placeholder="Ejemplo: BuscadorCapacitaciones.Ver"
              :invalid="intentoGuardar && !!errores.permiso"
            />
          </div>
          <div class="md:col-span-2 -mt-1">
            <span v-if="intentoGuardar && errores.permiso" class="text-red-500">{{
              errores.permiso
            }}</span>
            <small v-else class="block text-neutral-500 dark:text-zinc-400">
              Solo lo ve quien tiene ese permiso. En una novedad obligatoria es la función que se
              bloquea hasta ver el video y aprobar sus preguntas.
            </small>
          </div>
          <div class="md:col-span-2 grid grid-cols-3 gap-x-4">
            <div>
              <label for="tv-obligatorio">Obligatorio</label>
              <v-select
                inputId="tv-obligatorio"
                fluid
                v-model="form.obligatorio"
                :options="opcionesSiNo"
                optionLabel="item"
                optionValue="value"
              />
            </div>
            <div>
              <label for="tv-orden">Orden</label>
              <v-inputnumber inputId="tv-orden" fluid v-model="form.orden" :min="0" :max="9999" />
            </div>
            <div>
              <label for="tv-activo">Estatus</label>
              <v-select
                inputId="tv-activo"
                fluid
                v-model="form.activo"
                :options="opcionesActivo"
                optionLabel="item"
                optionValue="value"
              />
            </div>
          </div>
        </div>
      </section>

      <section>
        <h3 class="seccion-form-titulo">Archivo y capítulos</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3">
          <label
            class="flex flex-col items-center justify-center gap-1 p-4 min-h-28 rounded-lg border border-dashed text-center cursor-pointer transition-colors duration-200"
            :class="
              arrastrando
                ? 'border-[#283d98] bg-[#eef1fc] dark:border-[#8ea0f0] dark:bg-[#8ea0f0]/10'
                : 'border-neutral-300 dark:border-zinc-600 hover:border-[#283d98] dark:hover:border-[#8ea0f0]'
            "
            @dragover.prevent="arrastrando = true"
            @dragleave="arrastrando = false"
            @drop.prevent="soltarMp4"
          >
            <input type="file" accept="video/mp4,.mp4" class="sr-only" @change="elegirMp4Form" />
            <i class="pi pi-video text-xl! text-[#283d98] dark:text-[#8ea0f0]"></i>
            <template v-if="mp4Form">
              <span class="font-semibold break-all">{{ mp4Form.name }}</span>
              <span class="text-xs! text-neutral-500 dark:text-zinc-400"
                >{{ mb(mp4Form.size) }} · se sube y se cifra al guardar</span
              >
            </template>
            <template v-else>
              <span>{{
                form.id
                  ? 'Para reemplazar el video, arrástralo aquí o da clic'
                  : 'Arrastra el video aquí o da clic'
              }}</span>
              <span class="text-xs! text-neutral-500 dark:text-zinc-400"
                >{{ TEXTO_LIMITES_VIDEO }} · se cifra al guardar</span
              >
            </template>
          </label>
          <div>
            <div v-for="(r, i) in form.renglones" :key="i" class="flex items-center gap-2 mb-2">
              <v-inputtext
                v-model="r.tiempo"
                class="w-20"
                placeholder="0:00"
                maxlength="6"
                aria-label="Minuto del capítulo"
              />
              <v-inputtext
                v-model="r.titulo"
                fluid
                maxlength="120"
                placeholder="Título del capítulo"
                aria-label="Título del capítulo"
              />
              <v-button
                icon="pi pi-trash"
                severity="danger"
                text
                rounded
                size="small"
                aria-label="Quitar capítulo"
                @click="quitarCapitulo(i)"
              />
            </div>
            <v-button
              icon="pi pi-plus"
              label="Agregar capítulo"
              text
              size="small"
              @click="agregarCapitulo"
            />
            <span v-if="intentoGuardar && errores.capitulos" class="block text-red-500">{{
              errores.capitulos
            }}</span>
          </div>
        </div>
      </section>

      <div class="flex justify-end gap-3">
        <v-button
          icon="pi pi-times"
          label="Cancelar"
          severity="danger"
          size="small"
          text
          @click="editando = false"
        />
        <v-button
          icon="pi pi-save"
          label="Guardar"
          size="small"
          type="submit"
          :loading="guardando"
        />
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
        <label>Video ({{ TEXTO_LIMITES_VIDEO }})</label>
        <p v-if="archivosDe.tieneArchivo" class="m-0 text-sm">
          Actual: {{ formato(archivosDe.duracionSeg) }} · {{ mb(archivosDe.tamanoBytes) }}. Si subes
          otro, lo reemplaza.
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
        <v-button
          icon="pi pi-times"
          label="Cancelar"
          severity="danger"
          size="small"
          text
          :disabled="subiendo"
          @click="archivosDe = null"
        />
        <v-button
          icon="pi pi-save"
          label="Guardar"
          size="small"
          :loading="subiendo"
          :disabled="!mp4 && !subtitulos"
          @click="guardarArchivos"
        />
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
