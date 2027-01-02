<script setup lang="ts">
// Tipo de cambio vigente del cotizador (Banxico FIX cruzado con el DOF), visible arriba de la lista.
import { computed, ref } from 'vue'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { verificarPermiso } from '@/guards/verificarPermiso'
import { mensajeError } from '@/helper/mensajes'
import { actualizarTipoCambio, getTipoCambio, mensajeDe } from '../services/cotizacion'

const cliente = useQueryClient()
const { data: tc, isLoading } = useQuery({
  queryKey: ['cotizacionesTipoCambio'],
  queryFn: getTipoCambio,
})
const puedeActualizar =
  verificarPermiso('Cotizaciones.Crear') || verificarPermiso('Cotizaciones.Modificar')
const actualizando = ref(false)

const dma = (iso: string | null | undefined) =>
  iso ? iso.slice(0, 10).split('-').reverse().join('/') : ''

const vista = computed(() => {
  const t = tc.value
  if (!t) return null
  const estados = {
    Confirmado: { texto: 'Confirmado', punto: 'bg-emerald-500', icono: 'pi pi-check' },
    SoloDOF: { texto: 'Falta confirmar con Banxico', punto: 'bg-amber-500', icono: 'pi pi-clock' },
    Diferencia: {
      texto: 'Banxico y DOF no coinciden',
      punto: 'bg-red-500',
      icono: 'pi pi-exclamation-triangle',
    },
    Error: {
      texto: 'Sin respuesta de las fuentes',
      punto: 'bg-red-500',
      icono: 'pi pi-exclamation-triangle',
    },
  } as const
  const e = estados[t.estado] ?? estados.Error
  const fecha =
    t.estado === 'Confirmado'
      ? `FIX ${dma(t.fechaFix)}`
      : t.dofFecha
        ? `DOF ${dma(t.dofFecha)}`
        : ''
  const ayuda = [
    t.fuente,
    t.alerta,
    t.estado !== 'Confirmado' ? t.detalle : '',
    `Consultado ${dma(t.consultadoEn)} ${t.consultadoEn?.slice(11) ?? ''}`,
  ]
    .filter(Boolean)
    .join('\n')
  return { ...e, valor: t.valor != null ? Number(t.valor).toFixed(4) : '—', fecha, ayuda }
})

const actualizar = async () => {
  if (actualizando.value) return
  actualizando.value = true
  try {
    cliente.setQueryData(['cotizacionesTipoCambio'], await actualizarTipoCambio())
  } catch (e) {
    mensajeError(mensajeDe(e))
  } finally {
    actualizando.value = false
  }
}
</script>

<template>
  <div
    class="inline-flex items-center gap-2 bg-neutral-50 dark:bg-zinc-800 px-2.5 py-1 rounded-lg border border-neutral-200/70 dark:border-zinc-700 text-xs text-neutral-700 dark:text-zinc-300"
    :title="vista?.ayuda"
    aria-live="polite"
  >
    <span class="font-medium">Tipo de cambio</span>
    <template v-if="vista">
      <span class="font-semibold text-neutral-900 dark:text-zinc-50 tabular-nums">{{
        vista.valor
      }}</span>
      <span v-if="vista.fecha" class="text-neutral-500 dark:text-zinc-400"
        >· {{ vista.fecha }}</span
      >
      <span class="flex items-center gap-1">
        <span
          class="inline-block size-2 rounded-full"
          :class="vista.punto"
          aria-hidden="true"
        ></span>
        {{ vista.texto }}
      </span>
    </template>
    <span v-else-if="isLoading" class="text-neutral-500 dark:text-zinc-400">consultando…</span>
    <button
      v-if="puedeActualizar"
      type="button"
      class="flex items-center justify-center size-6 rounded-md hover:bg-white dark:hover:bg-zinc-700 transition-colors duration-150 cursor-pointer disabled:cursor-wait"
      :disabled="actualizando"
      aria-label="Actualizar tipo de cambio"
      title="Actualizar tipo de cambio"
      @click="actualizar"
    >
      <i class="pi pi-refresh text-xs!" :class="{ 'pi-spin': actualizando }" aria-hidden="true"></i>
    </button>
  </div>
</template>
