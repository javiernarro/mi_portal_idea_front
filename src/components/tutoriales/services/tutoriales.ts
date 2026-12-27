import { api_mi_portal, apiUrl } from '@/api'

// Tutoriales en video por perfil (Javier, 22-dic-2026)
export interface Capitulo {
  segundo: number
  titulo: string
}

export interface MiVideo {
  id: number
  titulo: string
  descripcion: string | null
  duracionSeg: number
  esNovedad: boolean
  obligatorio: boolean
  subtitulos: boolean
  publicadoEn: string | null
  permisoRequerido: string | null
  capitulos: Capitulo[]
  posicionSeg: number
  maxVistoSeg: number
  completado: boolean
  pendiente: boolean
  novedadAprobada: boolean
}

export interface EstadoTutoriales {
  vigentes: boolean
  exento: boolean
  induccionPendiente: number[]
  evaluacionInduccionPendiente: boolean
  novedadesPendientes: number[]
  bloqueado: boolean
  funcionesBloqueadas: { permiso: string; videoId: number }[]
}

export interface MisTutoriales {
  estado: EstadoTutoriales
  induccionAprobada: boolean
  videos: MiVideo[]
  ultimaEvaluacion: { tipo: string; videoId: number | null; calificacion: number | null; aprobada: boolean } | null
}

export interface PreguntaEvaluacion {
  id: number
  texto: string
  opciones: { id: number; texto: string }[]
}

export interface Evaluacion {
  evaluacionId: number
  tipo: 'INDUCCION' | 'NOVEDAD'
  preguntas: PreguntaEvaluacion[]
}

export interface ResultadoEvaluacion {
  calificacion: number
  aprobada: boolean
  aciertos: number
  total: number
  repetir: { id: number; titulo: string; segundos: number[] }[]
}

export const getMisTutoriales = async () => (await api_mi_portal.get<MisTutoriales>('/tutoriales/mis')).data

export const postAvance = async (videoId: number, posicion: number, termino = false) =>
  (await api_mi_portal.post<{ maxVistoSeg: number; completado: boolean }>(`/tutoriales/mis/videos/${videoId}/avance`, { posicion, termino })).data

export const postOpinion = async (videoId: number, util: boolean | null, duda: string | null) =>
  (await api_mi_portal.post(`/tutoriales/mis/videos/${videoId}/opinion`, { util, duda })).data

export const postIniciarEvaluacion = async (tipo: 'INDUCCION' | 'NOVEDAD', videoId?: number) =>
  (await api_mi_portal.post<Evaluacion>('/tutoriales/mis/evaluacion', { tipo, videoId: videoId ?? null })).data

export const postRespuestas = async (evaluacionId: number, respuestas: { preguntaId: number; opcionId: number }[]) =>
  (await api_mi_portal.post<ResultadoEvaluacion>(`/tutoriales/mis/evaluacion/${evaluacionId}/respuestas`, { respuestas })).data

/** Direcciones del reproductor (relativas a la API; la sesión viaja en la cookie). */
export const urlListaVideo = (videoId: number) => `${apiUrl}/tutoriales/videos/${videoId}/hls`
export const urlSubtitulos = (videoId: number) => `${apiUrl}/tutoriales/videos/${videoId}/subtitulos`

// ---------- Gestión ----------
export interface VideoGestion {
  id: number
  titulo: string
  descripcion: string | null
  duracionSeg: number
  tamanoBytes: number
  orden: number
  esNovedad: number
  obligatorio: number
  permisoRequerido: string | null
  activo: number
  publicadoEn: string | null
  perfiles: number[]
  tieneArchivo: boolean
  subtitulos: boolean
  procesando: boolean
  errorProceso: string | null
  preguntas: number
  capitulos: Capitulo[]
}

export interface Gestion {
  videos: VideoGestion[]
  perfiles: { id: number; nombre: string }[]
  espacio: { libreBytes: number; totalBytes: number } | null
  ffmpeg: boolean
}

export interface DatosVideo {
  titulo: string
  descripcion: string | null
  orden: number
  esNovedad: boolean
  obligatorio: boolean
  permisoRequerido: string | null
  activo: boolean
  perfiles: number[]
  capitulos: Capitulo[]
}

export interface PreguntaGestion {
  id: number
  texto: string
  segundoRespuesta: number | null
  activo: boolean
  opciones: { texto: string; correcta: boolean }[]
}

export const getGestion = async () => (await api_mi_portal.get<Gestion>('/tutoriales/gestion')).data
export const postVideo = async (d: DatosVideo) => (await api_mi_portal.post<{ id: number }>('/tutoriales/gestion/videos', d)).data
export const putVideo = async (id: number, d: DatosVideo) => (await api_mi_portal.put(`/tutoriales/gestion/videos/${id}`, d)).data
export const deleteVideo = async (id: number) => (await api_mi_portal.delete(`/tutoriales/gestion/videos/${id}`)).data

// Límites de los videos (Javier, 26-dic-2026). El servidor los vuelve a revisar: esto solo evita subir de balde.
export const MAX_VIDEO_BYTES = 1024 * 1024 * 1024
export const MAX_DURACION_MIN = 20
export const TEXTO_LIMITES_VIDEO = 'MP4 H.264 + AAC, máximo 1 GB y 20 minutos'

/** Duración del video leída por el navegador (sin subirlo); null si no se puede leer. */
const duracionLocal = (archivo: File) =>
  new Promise<number | null>((resolve) => {
    const url = URL.createObjectURL(archivo)
    const v = document.createElement('video')
    const fin = (d: number | null) => {
      URL.revokeObjectURL(url)
      resolve(d)
    }
    v.preload = 'metadata'
    v.onloadedmetadata = () => fin(Number.isFinite(v.duration) ? v.duration : null)
    v.onerror = () => fin(null)
    v.src = url
  })

/** Mensaje si el video no se puede subir, o null si está bien. */
export const revisarVideo = async (archivo: File) => {
  if (!/\.mp4$/i.test(archivo.name)) return 'Elige un video .MP4 (H.264 + AAC).'
  if (archivo.size > MAX_VIDEO_BYTES) return 'El video pesa más de 1 GB, el máximo por video.'
  const d = await duracionLocal(archivo)
  if (d !== null && d > MAX_DURACION_MIN * 60)
    return `El video dura más de ${MAX_DURACION_MIN} minutos. Pártelo en videos más cortos.`
  return null
}

/**
 * Sube el MP4 en partes de 8 MB (nginx y el servidor no reciben archivos tan grandes de una vez).
 * Pide la contraseña de la cuenta en cada video; el servidor la revisa antes de recibir la primera parte.
 */
export const subirVideo = async (
  id: number,
  archivo: File,
  password: string,
  alAvanzar: (porcentaje: number) => void,
) => {
  const { data } = await api_mi_portal.post<{ cargaId: number; tamanoParte: number }>(`/tutoriales/gestion/videos/${id}/carga`, {
    tamano: archivo.size,
    password,
  })
  const partes = Math.ceil(archivo.size / data.tamanoParte)
  for (let i = 0; i < partes; i++) {
    const fd = new FormData()
    fd.append('indice', String(i))
    fd.append('parte', archivo.slice(i * data.tamanoParte, (i + 1) * data.tamanoParte), 'parte.bin')
    await api_mi_portal.post(`/tutoriales/gestion/videos/${id}/carga/${data.cargaId}/parte`, fd)
    alAvanzar(Math.round(((i + 1) * 100) / partes))
  }
  return (await api_mi_portal.post(`/tutoriales/gestion/videos/${id}/carga/${data.cargaId}/fin`, {})).data
}

export const subirSubtitulos = async (id: number, archivo: File) => {
  const fd = new FormData()
  fd.append('archivo', archivo)
  return (await api_mi_portal.post(`/tutoriales/gestion/videos/${id}/subtitulos`, fd)).data
}
export const deleteSubtitulos = async (id: number) => (await api_mi_portal.delete(`/tutoriales/gestion/videos/${id}/subtitulos`)).data

export const getPreguntas = async (videoId: number) =>
  (await api_mi_portal.get<PreguntaGestion[]>(`/tutoriales/gestion/videos/${videoId}/preguntas`)).data
export const postPregunta = async (videoId: number, d: Omit<PreguntaGestion, 'id'>) =>
  (await api_mi_portal.post(`/tutoriales/gestion/videos/${videoId}/preguntas`, d)).data
export const putPregunta = async (id: number, d: Omit<PreguntaGestion, 'id'>) =>
  (await api_mi_portal.put(`/tutoriales/gestion/preguntas/${id}`, d)).data
export const deletePregunta = async (id: number) => (await api_mi_portal.delete(`/tutoriales/gestion/preguntas/${id}`)).data

export interface Configuracion {
  activo: boolean
  fechaAplicacion: string
  exentos: number
}
export const getConfiguracion = async () => (await api_mi_portal.get<Configuracion>('/tutoriales/gestion/configuracion')).data
export const putConfiguracion = async (activo: boolean, fechaAplicacion: string) =>
  (await api_mi_portal.put<Configuracion>('/tutoriales/gestion/configuracion', { activo, fechaAplicacion })).data

export interface PersonaExenta {
  id?: number
  empleadoId?: number
  numero: string | null
  nombre: string
  perfil: string
  primeraSesion?: string | null
  sesiones?: number
  yaExento?: boolean
  motivo?: string
  fecha?: string
}
export const postPropuestaExentos = async (fechaAplicacion: string) =>
  (await api_mi_portal.post<{ fechaAplicacion: string; personas: PersonaExenta[] }>('/tutoriales/gestion/exentos/propuesta', { fechaAplicacion })).data
export const getExentos = async () => (await api_mi_portal.get<PersonaExenta[]>('/tutoriales/gestion/exentos')).data
export const postExentos = async (empleados: number[], motivo: string | null) =>
  (await api_mi_portal.post('/tutoriales/gestion/exentos', { empleados, motivo })).data
/** Quitar la exención a una lista de números de empleado (Javier, 27-dic-2026). */
export interface ResultadoQuitarExentos {
  quitados: { numero: string; nombre: string }[]
  noEranExentos: { numero: string; nombre: string }[]
  noEncontrados: string[]
}
export const postQuitarExentos = async (numeros: string) =>
  (await api_mi_portal.post<ResultadoQuitarExentos>('/tutoriales/gestion/exentos/quitar', { numeros })).data
export const deleteExento = async (empleadoId: number) => (await api_mi_portal.delete(`/tutoriales/gestion/exentos/${empleadoId}`)).data
export const postBuscarPersonas = async (texto: string) =>
  (await api_mi_portal.post<PersonaExenta[]>('/tutoriales/gestion/personas', { texto })).data

export interface Opinion {
  id: number
  util: number | null
  duda: string | null
  atendida: number
  fecha: string
  video: string
  numero: string | null
  nombre: string
  perfil: string
}
export const getOpiniones = async () => (await api_mi_portal.get<Opinion[]>('/tutoriales/gestion/opiniones')).data
export const putAtendida = async (id: number) => (await api_mi_portal.put(`/tutoriales/gestion/opiniones/${id}/atendida`, {})).data

// ---------- Reporte ----------
export interface FilaReportePersona {
  id: number
  numero: string | null
  nombre: string
  perfil: string
  estatus: string
  exento: boolean
  videosVistos: number
  videosInduccion: number
  primerVideo: string | null
  ultimoAvance: string | null
  intentos: number
  ultimaCalificacion: number | null
  aprobadaEn: string | null
  novedadesAprobadas: number
}
export interface Reporte {
  personas: FilaReportePersona[]
  videos: { id: number; titulo: string; tipo: string; perfiles: string | null; duracionSeg: number; completos: number; enCurso: number; sirvio: number; noSirvio: number; dudas: number }[]
  preguntas: { id: number; pregunta: string; video: string; veces: number; falladas: number; porcentajeFallo: number | null }[]
}
export const getReporte = async () => (await api_mi_portal.get<Reporte>('/tutoriales/reporte')).data
export const getDetallePersona = async (id: number) => (await api_mi_portal.get(`/tutoriales/reporte/persona/${id}`)).data
export const getExcelReporte = async () =>
  (await api_mi_portal.get<Blob>('/tutoriales/reporte/excel', { responseType: 'blob' })).data
