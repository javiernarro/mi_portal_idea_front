import { useQuery } from '@tanstack/vue-query'
import { getDocumentosClase } from '../services/agente'

const useDocumentosAgente = (claseId: number) =>
  useQuery({ queryKey: ['getDocumentosAgente', claseId], queryFn: () => getDocumentosClase(claseId) })

export default useDocumentosAgente
