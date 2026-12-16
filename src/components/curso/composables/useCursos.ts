import { useQuery } from '@tanstack/vue-query'
import { getCursos } from '../services/curso'
import type { ICurso } from '../interfaces/curso'
import { computed, ref, watch } from 'vue'
import { FilterMatchMode } from '@primevue/core/api'

export const textoDivisionCurso = (v?: string | null) =>
  v === 'almacen' ? 'Almacén' : v === 'ems' ? 'EMS' : v === 'servicios' ? 'Servicios' : 'Sin definir'

export const OPCIONES_DIVISION_CURSO = [
  { item: 'Servicios', value: 'servicios' },
  { item: 'EMS', value: 'ems' },
  { item: 'Almacén', value: 'almacen' },
  { item: 'Sin definir', value: 'sin' },
]

const useCursos = () => {
  const cursos = ref<ICurso[]>([])

  const { data, isLoading } = useQuery({
    queryKey: ['getCursos'],
    queryFn: () => getCursos(),
  })

  watch(data, (payload) => {
    if (payload) {
      // Javier 16-dic-2026: texto de la División para mostrarla, ordenarla y buscarla
      cursos.value = payload.map((c: ICurso) => ({ ...c, divisionTexto: textoDivisionCurso(c.division) }))
    }
  })

  // Filtro por División (Todas = sin filtro)
  const division = ref<string | null>(null)
  const filas = computed(() =>
    division.value === null
      ? cursos.value
      : cursos.value.filter((c) => (division.value === 'sin' ? !c.division : c.division === division.value)),
  )

  const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
    clave: { value: null, matchMode: FilterMatchMode.STARTS_WITH },
    nombre: { value: null, matchMode: FilterMatchMode.STARTS_WITH },
  })

  return {
    cursos: filas,
    division,
    isLoading: computed(() => isLoading.value),

    filters,
  }
}

export default useCursos
