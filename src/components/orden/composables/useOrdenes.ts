import { useQuery } from '@tanstack/vue-query'
import { computed, ref, watch } from 'vue'
import { FilterMatchMode } from '@primevue/core/api'
import type { IOrden } from '../interfaces/orden'
import { getOrdenes } from '../services/orden'
import { api_mi_portal } from '@/api'

const useOrdenes = () => {
  const ordenes = ref<IOrden[]>([])
  const estatus = ref<string>('Todas')
  const empresa = ref<number | null>(-100)

  const { data, isLoading } = useQuery({
    queryKey: ['getOrdenes', estatus, empresa],
    queryFn: () => getOrdenes(estatus.value, empresa.value!),
  })

  watch(data, (payload) => {
    if (payload) {
      ordenes.value = payload
    }
  })

  const filters = ref({
    global: { value: null, matchMode: FilterMatchMode.CONTAINS },
    referencia: { value: null, matchMode: FilterMatchMode.STARTS_WITH },
  })

  const opcionesEstatus = ref([
    { item: 'Creada', value: 'Creada' },
    { item: 'Liberada', value: 'Liberada' },
    { item: 'Cerrada', value: 'Cerrada' },
    { item: 'Todas', value: 'Todas' },
  ])

  const descargar = async (nombre: string) => {
    const { data } = await api_mi_portal.get(`/orden/file/${encodeURIComponent(nombre)}`, {
      responseType: 'blob',
    })

    abrirOdescargar(data, nombre)
  }

  // El tipo del archivo sale de su extensión (las mismas que acepta el servidor) y no de la respuesta,
  // para que nunca se abra como página. Lo que no esté en la lista se descarga.
  const TIPOS: Record<string, string> = {
    pdf: 'application/pdf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  }

  const abrirOdescargar = (blob: Blob, nombre: string) => {
    const extension = nombre.split('.').pop()?.toLowerCase() ?? ''
    const tipo = Object.prototype.hasOwnProperty.call(TIPOS, extension) ? TIPOS[extension] : 'application/octet-stream'
    const fileURL = URL.createObjectURL(new Blob([blob], { type: tipo }))
    window.open(fileURL, '_blank') // abrir en nueva pestaña
  }

  const severity = (estatus: string) => {
    if (estatus === 'Creada') {
      return 'info'
    } else if (estatus === 'Liberada') {
      return 'warn'
    } else {
      return 'success'
    }
  }

  return {
    ordenes,
    estatus,
    empresa,

    isLoading: computed(() => isLoading.value),

    filters,

    opcionesEstatus,

    severity,

    descargar,
  }
}

export default useOrdenes
