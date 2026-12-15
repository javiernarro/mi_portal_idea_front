import { useMutation, useQueryClient } from '@tanstack/vue-query'
import type { AxiosError } from 'axios'
import type { IErrors } from '@/interfaces/errors'
import { computed } from 'vue'
import { mensajeError, mensajeOk } from '@/helper/mensajes'

/** Guardar / eliminar con el mismo manejo de mensajes que el resto del portal. */
const useAccion = <T, R = string>(
  clave: string,
  fn: (payload: T) => Promise<R>,
  recargar: string[] = ['getAgentes'],
  ok?: (r: R) => string | null,
) => {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationKey: [clave],
    mutationFn: fn,
    onSuccess: (payload: R) => {
      const texto = ok ? ok(payload) : (payload as unknown as string)
      if (texto) mensajeOk(texto)
      recargar.forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }))
    },
    onError: (error: AxiosError) => {
      const data = error.response?.data as IErrors | undefined
      mensajeError(data?.errors?.[0]?.message ?? 'No se pudo completar la operación.')
    },
  })
  return {
    mutation,
    isPending: computed(() => mutation.isPending.value),
    isSuccess: computed(() => mutation.isSuccess.value),
  }
}

export default useAccion
