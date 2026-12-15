import { api_mi_portal } from '@/api'
import type { IAgente, IAgenteActivo, IBitacoraAgente, IInstructorAgente } from '../interfaces/agente'
import type { IAnalisis, IConfirmacion, IDocumentosClase } from '../interfaces/documentos'

export const getAgentes = async (): Promise<IAgente[]> => {
  const { data } = await api_mi_portal.get<IAgente[]>(`/agentes`)
  return data
}

export const getAgentesActivos = async (): Promise<IAgenteActivo[]> => {
  const { data } = await api_mi_portal.get<IAgenteActivo[]>(`/agentes-activos`)
  return data
}

export const getAgente = async (id: number): Promise<IAgente> => {
  const { data } = await api_mi_portal.get<IAgente>(`/agente/${id}`)
  return data
}

export const postAgente = async (payload: IAgente): Promise<string> => {
  const { data } = await api_mi_portal.post<string>(`/agente`, payload)
  return data
}

export const updateAgente = async (payload: IAgente): Promise<string> => {
  const { data } = await api_mi_portal.put<string>(`/agente`, payload)
  return data
}

export const deleteAgente = async (id: number): Promise<string> => {
  const { data } = await api_mi_portal.delete<string>(`/agente/${id}`)
  return data
}

export const getBitacora = async (id: number): Promise<IBitacoraAgente[]> => {
  const { data } = await api_mi_portal.get<IBitacoraAgente[]>(`/agente/bitacora/${id}`)
  return data
}

export const guardarInstructor = async (payload: IInstructorAgente): Promise<string> => {
  const { data } = payload.id
    ? await api_mi_portal.put<string>(`/agente-instructor`, payload)
    : await api_mi_portal.post<string>(`/agente-instructor`, payload)
  return data
}

// Documentos del agente en una capacitación
export const getDocumentosClase = async (claseId: number): Promise<IDocumentosClase> => {
  const { data } = await api_mi_portal.get<IDocumentosClase>(`/clase/documentos-agente/${claseId}`)
  return data
}

export const analizarDocumentos = async (payload: FormData): Promise<IAnalisis> => {
  const { data } = await api_mi_portal.post<IAnalisis>(`/clase/documentos-agente/analizar`, payload)
  return data
}

export const confirmarDocumentos = async (
  payload: IConfirmacion,
): Promise<{ mensaje: string; guardadas: number; hojasSinFirma: number[] }> => {
  const { data } = await api_mi_portal.post(`/clase/documentos-agente/confirmar`, payload)
  return data
}

export const descartarCarga = async (id: number): Promise<string> => {
  const { data } = await api_mi_portal.delete<string>(`/carga-agente/${id}`)
  return data
}

export const deleteDocumento = async (id: number): Promise<string> => {
  const { data } = await api_mi_portal.delete<string>(`/documento-agente/${id}`)
  return data
}

/** PDF protegido como Blob (constancia, diploma u original de la carga). */
export const descargarPdf = async (ruta: string): Promise<Blob> => {
  const { data } = await api_mi_portal.get<Blob>(ruta, { responseType: 'blob' })
  return data
}

export const subirInforme = async (claseId: number, archivos: File[]): Promise<string> => {
  const formData = new FormData()
  archivos.forEach((f) => formData.append('files', f))
  formData.append('claseId', String(claseId))
  formData.append('tipo', 'INFORME_FINAL')
  const { data } = await api_mi_portal.post<string>(`/clase/archivos`, formData)
  return data
}
