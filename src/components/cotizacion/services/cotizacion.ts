// Cotizador de cursos foráneos (Javier, 23-dic-2026). El servidor asigna folio, tipo de cambio y costeo.
import { api_mi_portal } from '@/api'

export const ESTADOS = [
  'Borrador',
  'Enviada',
  'En negociación',
  'Aceptada',
  'Con orden',
  'Rechazada',
  'Vencida',
] as const
export type Estado = (typeof ESTADOS)[number]
export type Moneda = 'USD' | 'MXN'

/** Mismas reglas que el servidor; aquí solo deciden qué botones se muestran. */
export const TRANSICIONES: Record<Estado, readonly Estado[]> = {
  Borrador: ['Enviada'],
  Enviada: ['En negociación', 'Aceptada', 'Rechazada'],
  'En negociación': ['Enviada', 'Aceptada', 'Rechazada'],
  Aceptada: ['Con orden', 'Rechazada'],
  'Con orden': [],
  Rechazada: [],
  Vencida: ['Enviada', 'Rechazada'],
}
export const EDITABLES: readonly Estado[] = ['Borrador', 'Enviada', 'En negociación', 'Vencida']

export interface IRenglon {
  conceptoId?: number | null
  seccion: 'Viaje' | 'Shop'
  nombre: string
  unidad: string
  cantidad: number
  precioMxn: number
  tarifaReferenciaMxn?: number
  fuente: 'Referencia' | 'Concur'
  fechaConcur?: string | null
}

export interface ICotizacion {
  id: number
  serie: string
  anio: number
  folio: string
  estado: Estado
  revision: number
  empresaId: number
  empresa: string
  contactoNombre: string | null
  contactoCorreo: string | null
  contactoTelefono: string | null
  cartaId: number | null
  cursoId: number | null
  curso: string
  modelos: string | null
  horas: number
  fechaInicio: string | null
  fechaFin: string | null
  destino: string | null
  lugar: string | null
  sucursalId: number | null
  participantes: number
  personasViajan: number
  instructorPrimarioId: number | null
  instructorSecundarioId: number | null
  instructorPrimario: string | null
  instructorSecundario: string | null
  moneda: Moneda
  vigenciaDias: number
  objetivo: string | null
  dirigidoA: string | null
  requisito: string | null
  duracionTexto: string | null
  ejecucionTexto: string | null
  participantesTexto: string | null
  aporteCliente: string | null
  tcValor: string | null
  tcFecha: string | null
  tcFuente: string | null
  tcConfirmado: number
  tarifaInstructorUsd?: string
  contingenciaPct?: string
  margenPct?: string
  redondeoUsd?: number
  instructorUsd?: string
  recuperableUsd?: string
  contingenciaUsd?: string
  ventaRecuperableUsd?: string
  subtotalUsd: string
  ivaUsd: string
  totalUsd: string
  subtotalMoneda: string
  totalMoneda: string
  fechaEmision: string
  fechaEnvio: string | null
  fechaVencimiento: string | null
  proximoSeguimiento: string | null
  seguimientos: number
  ordenId: number | null
  ordenReferencia: string | null
  motivoRechazo: string | null
  creadoPor: string | null
  actualizado: string
  renglones?: (IRenglon & { id: number })[]
  agenda?: { bloqueos: string[]; avisos: string[] }
}

export interface ICarta {
  id: number
  nombre: string
  titulo: string
  modelosTexto: string | null
  cursoId: number | null
  objetivo: string
  horasBase: number
  horario: string | null
  requerimientos: string | null
  lugar: string | null
  maxParticipantes: number
  temario: { titulo: string; temas: string[] }[]
  activo: number
  modelos: number[]
  updatedAt?: string
}

export interface IConcepto {
  id: number
  seccion: 'Viaje' | 'Shop'
  nombre: string
  destino: string | null
  unidad: string
  porPersona: number
  tarifaMxn: string
  orden: number
  activo: number
}

export interface ICatalogos {
  empresas: { id: number; razonSocial: string }[]
  modelos: { id: number; nombre: string }[]
  cursos: { id: number; nombre: string }[]
  sucursales: { id: number; nombre: string; empresaId: number }[]
  instructores: { id: number; nombre: string; idUsuario: string | null }[]
  conceptos: IConcepto[]
  cartas: ICarta[]
  parametros: {
    vigenciaDias: number
    evaluacion: string
    incluye: string
    tarifa?: number
    contingencia?: number
    margen?: number
    redondeo?: number
  }
}

export interface ITipoCambio {
  estado: 'Confirmado' | 'Diferencia' | 'SoloDOF' | 'Error'
  fechaFix: string | null
  valor: number | null
  dofFecha: string | null
  dofValor: number | null
  detalle: string
  fuente: string
  alerta: string | null
  consultadoEn: string
}

export interface IResumen {
  anio: number
  porEstado: Record<string, number>
  porVencer: number
  seguimientosAtrasados: number
  aceptado: { moneda: string; importe: number }[]
}

export interface IPdfCliente {
  folio: string
  borrador: boolean
  revision: number
  encabezado: string
  curso: string
  objetivo: string
  dirigidoA: string
  requisito: string
  duracion: string
  ejecucion: string
  participantes: string
  evaluacion: string
  aporteCliente: string
  costo: string
  incluye: string
  contacto: {
    razonSocial: string
    telefono: string
    direccion: string
    ciudad: string
    estado: string
    correo: string
    nombre: string | null
  }
  cliente: { nombre: string; contacto: string; fecha: string; pais: string }
  condiciones: string[]
  pie: { titulo: string; telefono: string; correo: string; direccion: string }
}

export type ICotizacionEntrada = Omit<
  ICotizacion,
  | 'id'
  | 'serie'
  | 'anio'
  | 'folio'
  | 'estado'
  | 'revision'
  | 'empresa'
  | 'instructorPrimario'
  | 'instructorSecundario'
  | 'duracionTexto'
  | 'tcValor'
  | 'tcFecha'
  | 'tcFuente'
  | 'tcConfirmado'
  | 'subtotalUsd'
  | 'ivaUsd'
  | 'totalUsd'
  | 'subtotalMoneda'
  | 'totalMoneda'
  | 'fechaEmision'
  | 'fechaEnvio'
  | 'fechaVencimiento'
  | 'seguimientos'
  | 'ordenId'
  | 'ordenReferencia'
  | 'motivoRechazo'
  | 'creadoPor'
  | 'actualizado'
  | 'agenda'
  | 'renglones'
  | 'tarifaInstructorUsd'
  | 'contingenciaPct'
  | 'margenPct'
  | 'redondeoUsd'
  | 'instructorUsd'
  | 'recuperableUsd'
  | 'contingenciaUsd'
  | 'ventaRecuperableUsd'
> & { renglones: IRenglon[] }

const get = async <T>(url: string, params?: Record<string, unknown>) =>
  (await api_mi_portal.get<T>(url, { params })).data

export const getCotizaciones = (anio?: number) =>
  get<ICotizacion[]>('/cotizaciones', anio ? { anio } : undefined)
export const getCotizacion = (id: number) => get<ICotizacion>(`/cotizaciones/${id}`)
export const getResumen = () => get<IResumen>('/cotizaciones/resumen')
export const getTipoCambio = () => get<ITipoCambio>('/cotizaciones/tipo-cambio')
export const actualizarTipoCambio = async () =>
  (await api_mi_portal.post<ITipoCambio>('/cotizaciones/tipo-cambio/actualizar', {})).data
export const getCatalogos = () => get<ICatalogos>('/cotizaciones/catalogos')
export const getBitacora = (id: number) =>
  get<{ id: number; accion: string; detalle: string; fecha: string; nombre: string }[]>(
    `/cotizaciones/${id}/bitacora`,
  )
export const getRevisiones = (id: number) =>
  get<
    {
      id: number
      revision: number
      fecha: string
      nombre: string
      subtotalMoneda: string
      moneda: string
      horas: number
    }[]
  >(`/cotizaciones/${id}/revisiones`)
export const getOrdenesDisponibles = (id: number) =>
  get<
    {
      id: number
      referencia: string | null
      referenciaSap: string | null
      estatus: string
      fecha: string
    }[]
  >(`/cotizaciones/${id}/ordenes`)
export const getPdfCliente = (id: number) => get<IPdfCliente>(`/cotizaciones/${id}/pdf-cliente`)
export const getPdfInterno = (id: number) =>
  get<ICotizacion & { iva: number; renglones: IRenglon[] }>(`/cotizaciones/${id}/pdf-interno`)
export const getCartaDeCotizacion = (id: number) => get<ICarta>(`/cotizaciones/${id}/carta`)

export const postCotizacion = async (d: ICotizacionEntrada) =>
  (
    await api_mi_portal.post<{ mensaje: string; id: number; folio: string; avisos: string[] }>(
      '/cotizaciones',
      d,
    )
  ).data
export const putCotizacion = async (id: number, d: ICotizacionEntrada) =>
  (
    await api_mi_portal.put<{ mensaje: string; id: number; folio: string; avisos: string[] }>(
      `/cotizaciones/${id}`,
      d,
    )
  ).data
export const putEstado = async (
  id: number,
  d: { estado: Estado; motivo?: string | null; nota?: string | null; ordenId?: number | null },
) =>
  (
    await api_mi_portal.put<{ mensaje: string; alerta: string | null }>(
      `/cotizaciones/${id}/estado`,
      d,
    )
  ).data
export const postSeguimiento = async (
  id: number,
  d: { nota: string; proximoSeguimiento: string | null },
) => (await api_mi_portal.post<string>(`/cotizaciones/${id}/seguimiento`, d)).data
export const postAgenda = async (d: Record<string, unknown>) =>
  (await api_mi_portal.post<{ bloqueos: string[]; avisos: string[] }>('/cotizaciones/agenda', d))
    .data
export const postSugerirGastos = async (d: {
  horas: number
  participantes: number
  personasViajan: number
  destino: string | null
}) => (await api_mi_portal.post<IRenglon[]>('/cotizaciones/sugerir-gastos', d)).data

// Parámetros, catálogo y cartas
export const getParametros = () => get<Record<string, string>>('/cotizaciones/parametros')
export const putParametros = async (d: Record<string, unknown>) =>
  (await api_mi_portal.put<string>('/cotizaciones/parametros', d)).data
export const getConceptos = () => get<IConcepto[]>('/cotizaciones/conceptos')
export const guardarConcepto = async (id: number | null, d: Record<string, unknown>) =>
  (id
    ? await api_mi_portal.put<string>(`/cotizaciones/conceptos/${id}`, d)
    : await api_mi_portal.post<string>('/cotizaciones/conceptos', d)
  ).data
export const getBitacoraConfig = () =>
  get<
    {
      id: number
      tabla: string
      registro: string
      accion: string
      detalle: string
      fecha: string
      nombre: string
    }[]
  >('/cotizaciones/bitacora-configuracion')
export const getCartas = () => get<ICarta[]>('/cotizaciones/cartas')
export const getCarta = (id: number) => get<ICarta>(`/cotizaciones/cartas/${id}`)
export const guardarCarta = async (id: number | null, d: Record<string, unknown>) =>
  (id
    ? await api_mi_portal.put<{ mensaje: string; id: number }>(`/cotizaciones/cartas/${id}`, d)
    : await api_mi_portal.post<{ mensaje: string; id: number }>('/cotizaciones/cartas', d)
  ).data

/** Mensaje del servidor en un error de axios. */
export const mensajeDe = (e: unknown) =>
  (e as { response?: { data?: { mensaje?: string; errors?: { message?: string }[] } } })?.response
    ?.data?.errors?.[0]?.message ??
  (e as { response?: { data?: { mensaje?: string } } })?.response?.data?.mensaje ??
  'No se pudo completar la acción.'

export const dinero = (n: number | string | null | undefined, moneda?: string) =>
  `$ ${Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${moneda ? ` ${moneda}` : ''}`

/** Colores del semáforo del portal (etiquetas v-tag). */
export const severidad = (e: string) =>
  ({
    Borrador: 'secondary',
    Enviada: 'info',
    'En negociación': 'warn',
    Aceptada: 'success',
    'Con orden': 'success',
    Rechazada: 'danger',
    Vencida: 'contrast',
  })[e] ?? 'secondary'

export const PUNTO: Record<string, string> = {
  Borrador: 'bg-neutral-400 dark:bg-zinc-400',
  Enviada: 'bg-sky-500 dark:bg-sky-400',
  'En negociación': 'bg-orange-500 dark:bg-orange-400',
  Aceptada: 'bg-green-500 dark:bg-green-400',
  'Con orden': 'bg-emerald-700 dark:bg-emerald-400',
  Rechazada: 'bg-red-500 dark:bg-red-400',
  Vencida: 'bg-zinc-700 dark:bg-zinc-300',
}

/** Mismo cálculo que el servidor (helpers/reglasCotizacion.ts del API), solo para el resumen al escribir. */
export const estimarCosteo = (e: {
  horas: number
  tarifa: number
  contingencia: number
  margen: number
  redondeo: number
  tc: number | null
  moneda: Moneda
  renglones: { seccion: string; cantidad: number; precioMxn: number }[]
}) => {
  if (!e.tc || e.tc <= 0) return null
  const instructorUsd = Math.max(0, e.horas) * Math.max(0, e.tarifa)
  const mxn = e.renglones.reduce(
    (n, r) => n + Math.max(0, Number(r.cantidad) || 0) * Math.max(0, Number(r.precioMxn) || 0),
    0,
  )
  const recuperable = mxn / e.tc
  const venta =
    (recuperable * (1 + Math.min(100, Math.max(0, e.contingencia)) / 100)) /
    (1 - Math.min(95, Math.max(0, e.margen)) / 100)
  const redondeo = Math.max(1, Math.round(e.redondeo))
  const subtotalUsd = Math.ceil((instructorUsd + venta - 1e-9) / redondeo) * redondeo
  const subtotal = e.moneda === 'USD' ? subtotalUsd : subtotalUsd * e.tc
  return {
    instructorUsd,
    gastosMxn: mxn,
    ventaRecuperableUsd: venta,
    subtotalUsd,
    subtotal,
    iva: subtotal * 0.16,
    total: subtotal * 1.16,
  }
}
