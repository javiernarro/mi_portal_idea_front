import { useQuery } from '@tanstack/vue-query'
import { computed, reactive, ref, watch } from 'vue'
import moment from 'moment'
import type { IFiltrosBuscador } from '../interfaces/buscador'
import { descargarExcelBuscador, getOpcionesBuscador, getResultadosBuscador } from '../services/buscador'

const vacios = (): IFiltrosBuscador => ({
  vista: 'capacitacion',
  texto: '',
  empresaId: null,
  instructorId: null,
  agenteId: null,
  cursoId: null,
  modeloId: null,
  anio: null,
  tipoCapacitacion: null,
  modalidad: null,
  division: null,
  ubicacionId: null,
  areaTematicaId: null,
  ocupacionId: null,
  desde: null,
  hasta: null,
  resultado: null,
  conOrden: null,
  departamentoId: null,
  sucursalId: null,
  tipoEmpleado: null,
})

/** Filtros que solo están en la búsqueda avanzada (para mostrar cuántos hay puestos). */
const AVANZADOS: (keyof IFiltrosBuscador)[] = [
  'tipoCapacitacion',
  'agenteId',
  'modalidad',
  'division',
  'ubicacionId',
  'areaTematicaId',
  'ocupacionId',
  'desde',
  'hasta',
  'resultado',
  'conOrden',
  'departamentoId',
  'sucursalId',
  'tipoEmpleado',
]

/** Convierte los filtros a la dirección (?cursoId=3...). Solo los que tienen valor. */
export const aParametros = (f: IFiltrosBuscador): Record<string, string> => {
  const p: Record<string, string> = {}
  for (const [k, v] of Object.entries(f)) {
    if (v === null || v === undefined || v === '') continue
    p[k] = v instanceof Date ? moment(v).format('YYYY-MM-DD') : String(v).trim()
  }
  return p
}

export const useBuscador = (inicial: Partial<IFiltrosBuscador> = {}) => {
  // Lo que está escrito en pantalla, y lo que se buscó (el texto espera a que se deje de escribir)
  const filtros = reactive<IFiltrosBuscador>({ ...vacios(), ...inicial })
  const aplicados = ref<Record<string, string>>(aParametros(filtros))
  let espera: ReturnType<typeof setTimeout> | undefined

  const buscar = () => {
    clearTimeout(espera)
    aplicados.value = aParametros(filtros)
  }

  // Búsqueda sencilla: se aplica sola al cambiar (el texto, medio segundo después de escribir)
  watch(
    () => [filtros.vista, filtros.empresaId, filtros.instructorId, filtros.cursoId, filtros.modeloId, filtros.anio],
    buscar,
  )
  watch(
    () => filtros.texto,
    () => {
      clearTimeout(espera)
      espera = setTimeout(buscar, 500)
    },
  )

  const limpiar = () => {
    Object.assign(filtros, { ...vacios(), vista: filtros.vista })
    buscar()
  }

  const limpiarAvanzados = () => {
    const v = vacios()
    for (const k of AVANZADOS) (filtros as Record<string, unknown>)[k] = v[k]
  }

  const avanzadosActivos = computed(() => AVANZADOS.filter((k) => aplicados.value[k] !== undefined).length)

  const { data: opciones } = useQuery({
    queryKey: ['getOpcionesBuscador'],
    queryFn: getOpcionesBuscador,
    staleTime: 5 * 60 * 1000,
  })

  const { data, isFetching } = useQuery({
    queryKey: ['getResultadosBuscador', aplicados],
    queryFn: () => getResultadosBuscador(aplicados.value),
  })

  const exportando = ref(false)
  const exportar = async () => {
    exportando.value = true
    try {
      await descargarExcelBuscador(aplicados.value)
    } finally {
      exportando.value = false
    }
  }

  return {
    filtros,
    buscar,
    limpiar,
    limpiarAvanzados,
    avanzadosActivos,
    opciones,
    resultado: data,
    cargando: computed(() => isFetching.value),
    exportar,
    exportando,
  }
}
