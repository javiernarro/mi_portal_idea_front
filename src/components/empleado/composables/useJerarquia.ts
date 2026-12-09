import { useQuery } from '@tanstack/vue-query'
import { computed, ref } from 'vue'
import { formatearNombre } from '@/helper/formatearNombre'
import { getJerarquia } from '../services/empleado'
import type { IEmpleado } from '../interfaces/empleado'
import type { INodoJerarquia } from '../interfaces/jerarquia'

export type RolNodo = 'jefe' | 'persona' | 'gente'

export interface TreeNode {
  key: string
  data: number
  empresa: string
  label: string
  rol: RolNodo
  activo: boolean
  numGente: number
  tieneJefe: boolean
  styleClass?: string
  children?: TreeNode[]
}

const nodo = (n: INodoJerarquia, rol: RolNodo, children: TreeNode[] = []): TreeNode => ({
  key: `${rol}-${n.id}`,
  data: n.id,
  empresa: n.empresa || 'Sin empresa',
  label: formatearNombre(n as unknown as IEmpleado),
  rol,
  activo: Number(n.activo) === 1,
  numGente: Number(n.numGente) || 0,
  tieneJefe: Number(n.tieneJefe) > 0,
  children,
})

/**
 * Organigrama de una persona (Javier 9-dic-2026): arriba su jefe directo (flecha para subir),
 * al centro la persona y abajo su gente directa (flecha para bajar).
 */
const useJerarquia = () => {
  const id = ref<number | null>(null)
  const idInicial = ref<number | null>(null)

  const {
    data: jerarquia,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['getJerarquia', id],
    queryFn: () => getJerarquia(id.value!),
    enabled: () => id.value !== null,
    retry: 0,
  })

  const arbol = computed<TreeNode | null>(() => {
    const d = jerarquia.value
    if (!d || !d.persona) return null
    const persona = nodo(d.persona, 'persona', (d.gente || []).map((g) => nodo(g, 'gente')))
    return d.jefe ? nodo(d.jefe, 'jefe', [persona]) : persona
  })

  /** La persona no tiene jefe ni gente registrados. */
  const sinRelaciones = computed(() => !!jerarquia.value?.persona && !jerarquia.value.jefe && !jerarquia.value.gente?.length)

  const iniciar = (payload: number) => {
    idInicial.value = payload
    id.value = payload
  }

  const seleccionarid = (payload: number) => {
    id.value = payload
  }

  const volverAlInicio = () => {
    id.value = idInicial.value
  }

  return {
    id,
    idInicial,
    arbol,
    sinRelaciones,
    isLoading,
    error,
    iniciar,
    seleccionarid,
    volverAlInicio,
  }
}

export default useJerarquia
