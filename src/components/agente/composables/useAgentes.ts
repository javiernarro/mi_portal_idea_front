import { useQuery } from '@tanstack/vue-query'
import { computed, ref, watch } from 'vue'
import { FilterMatchMode } from '@primevue/core'
import { getAgente, getAgentes, getAgentesActivos, getBitacora } from '../services/agente'
import type { IAgente } from '../interfaces/agente'

export const useAgentes = () => {
  const agentes = ref<IAgente[]>([])
  const { data, isLoading } = useQuery({ queryKey: ['getAgentes'], queryFn: () => getAgentes() })
  watch(data, (payload) => {
    if (payload) agentes.value = payload
  })
  const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
  })
  return { agentes, isLoading: computed(() => isLoading.value), filters }
}

export const useAgente = (id: number) => {
  const agente = ref<IAgente>({} as IAgente)
  const { data, isLoading } = useQuery({ queryKey: ['getAgente', id], queryFn: () => getAgente(id) })
  watch(
    data,
    (payload) => {
      if (payload) agente.value = payload
    },
    { immediate: true },
  )
  return { agente, isLoading: computed(() => isLoading.value) }
}

/** Agentes activos con sus instructores (Crear / Modificar capacitación). */
export const useAgentesActivos = (habilitado: boolean) =>
  useQuery({ queryKey: ['getAgentesActivos'], queryFn: () => getAgentesActivos(), enabled: habilitado })

export const useBitacora = (id: number) =>
  useQuery({ queryKey: ['getBitacoraAgente', id], queryFn: () => getBitacora(id) })
