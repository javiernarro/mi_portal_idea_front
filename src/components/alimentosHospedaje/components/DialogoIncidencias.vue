<script setup lang="ts">
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
// Incidencias de un dormitorio (Javier, 9-dic-2026): del dormitorio completo, de una cama o de la regadera
// (solo VIP). Se cierran como resueltas o no resueltas, siempre con justificación; todo queda en bitácora.
import { computed, ref, watch } from 'vue'
import { mensajeOk } from '@/helper/mensajes'
import type { ElementoIncidencia, ICama, IHabitacion, IIncidencia } from '../interfaces/alimentosHospedaje'
import { useIncidencias, usePermisosAH } from '../composables/useAlimentosHospedaje'

const props = defineProps<{
  habitacion: IHabitacion
  camas: ICama[]
  camaId: string | null
}>()
const visible = defineModel<boolean>('visible', { required: true })
const { puedeModificar } = usePermisosAH()
const { incidencias, isLoading, registrar, cerrar } = useIncidencias(() =>
  visible.value ? props.habitacion.id : null,
)

// Registrar
const objetivo = ref<string>('dormitorio')
const descripcion = ref('')
const esVip = computed(() => props.habitacion.tipo === 'vip')
const objetivos = computed(() => [
  { value: 'dormitorio', label: `${props.habitacion.nombre} (completo)` },
  ...(esVip.value
    ? [{ value: 'regadera', label: 'Regadera' }]
    : props.camas.map((c) => ({ value: `cama:${c.id}`, label: `Cama ${c.numero}` }))),
])
watch(visible, (v) => {
  if (!v) return
  objetivo.value = props.camaId && !esVip.value ? `cama:${props.camaId}` : 'dormitorio'
  descripcion.value = ''
  cerrando.value = null
})
const guardar = async () => {
  const esCama = objetivo.value.startsWith('cama:')
  const r = await registrar
    .mutateAsync({
      habitacionId: props.habitacion.id,
      elemento: (esCama ? 'cama' : objetivo.value) as ElementoIncidencia,
      camaId: esCama ? objetivo.value.slice(5) : null,
      descripcion: descripcion.value.trim(),
    })
    .catch(() => null)
  if (!r) return
  descripcion.value = ''
  mensajeOk('Incidencia registrada')
}

// Cerrar
const cerrando = ref<IIncidencia | null>(null)
const resultado = ref<'RESUELTA' | 'NO_RESUELTA'>('RESUELTA')
const justificacion = ref('')
const resultados = [
  { value: 'RESUELTA', label: 'Resuelta' },
  { value: 'NO_RESUELTA', label: 'No resuelta' },
]
const abrirCierre = (i: IIncidencia) => {
  cerrando.value = i
  resultado.value = 'RESUELTA'
  justificacion.value = ''
}
const confirmarCierre = async () => {
  if (!cerrando.value) return
  const r = await cerrar
    .mutateAsync({ id: cerrando.value.id, resultado: resultado.value, justificacion: justificacion.value.trim() })
    .catch(() => null)
  if (!r) return
  cerrando.value = null
  mensajeOk('Incidencia cerrada')
}

const que = (i: IIncidencia) => {
  if (i.elemento === 'regadera') return 'Regadera'
  if (i.elemento === 'cama') return `Cama ${props.camas.find((c) => c.id === i.camaId)?.numero ?? i.camaId}`
  return 'Dormitorio'
}
const estadoTexto = { ABIERTA: 'Abierta', RESUELTA: 'Resuelta', NO_RESUELTA: 'No resuelta' } as const
const estadoSeveridad = { ABIERTA: 'warn', RESUELTA: 'success', NO_RESUELTA: 'secondary' } as const
const fecha = (v: string | null) => (v ? v.slice(0, 16).replace('T', ' ') : '')
</script>

<template>
  <v-dialog
    v-model:visible="visible"
    modal
    :header="`Incidencias · ${habitacion.nombre}`"
    class="w-[95vw] md:w-[760px]"
  >
    <div v-if="puedeModificar" class="grid grid-cols-1 md:grid-cols-[220px_1fr_auto] gap-3 items-end mb-4">
      <div>
        <label>Dónde</label>
        <v-select fluid v-model="objetivo" :options="objetivos" optionLabel="label" optionValue="value" />
      </div>
      <div>
        <label>Descripción</label>
        <v-inputtext fluid v-model="descripcion" maxlength="255" placeholder="Ej. daño en chapa, fuga en regadera" />
      </div>
      <v-button
        label="Registrar"
        icon="pi pi-plus"
        :disabled="!descripcion.trim()"
        :loading="registrar.isPending.value"
        @click="guardar"
      />
    </div>

    <v-datatable
      :value="incidencias"
      dataKey="id"
      showGridlines
      size="small"
      responsiveLayout="scroll"
      :loading="isLoading"
      paginator
      :rows="FILAS_POR_PAGINA" :rowsPerPageOptions="OPCIONES_FILAS"
    >
      <template #empty><EsqueletoTabla v-if="isLoading" /><template v-else>Sin incidencias registradas.</template></template>
      <v-column header="Dónde">
        <template #body="{ data }: { data: IIncidencia }">{{ que(data) }}</template>
      </v-column>
      <v-column field="descripcion" header="Descripción" />
      <v-column header="Estado">
        <template #body="{ data }: { data: IIncidencia }">
          <v-tag class="w-full" :value="estadoTexto[data.estado]" :severity="estadoSeveridad[data.estado]" />
        </template>
      </v-column>
      <v-column header="Registró">
        <template #body="{ data }: { data: IIncidencia }">
          {{ data.creadoPor }}<br /><span class="text-xs text-neutral-500 dark:text-zinc-400">{{ fecha(data.creadoEn) }}</span>
        </template>
      </v-column>
      <v-column header="Cierre">
        <template #body="{ data }: { data: IIncidencia }">
          <template v-if="data.estado !== 'ABIERTA'">
            {{ data.justificacion }}<br />
            <span class="text-xs text-neutral-500 dark:text-zinc-400">{{ data.cerradoPor }} · {{ fecha(data.cerradoEn) }}</span>
          </template>
          <v-button
            v-else-if="puedeModificar"
            label="Cerrar"
            icon="pi pi-check"
            size="small"
            severity="secondary"
            outlined
            @click="abrirCierre(data)"
          />
        </template>
      </v-column>
    </v-datatable>
  </v-dialog>

  <v-dialog
    :visible="!!cerrando"
    @update:visible="(v: boolean) => !v && (cerrando = null)"
    modal
    header="Cerrar incidencia"
    class="w-[95vw] md:w-[480px]"
  >
    <div class="grid grid-cols-1 gap-3">
      <div class="text-sm">{{ cerrando ? `${que(cerrando)}: ${cerrando.descripcion}` : '' }}</div>
      <div>
        <label>Resultado</label>
        <v-select fluid v-model="resultado" :options="resultados" optionLabel="label" optionValue="value" />
      </div>
      <div>
        <label>Justificación</label>
        <v-textarea fluid v-model="justificacion" rows="3" autoResize maxlength="500" />
      </div>
    </div>
    <template #footer>
      <v-button label="Cancelar" severity="secondary" outlined @click="cerrando = null" />
      <v-button
        label="Guardar"
        icon="pi pi-check"
        :disabled="!justificacion.trim()"
        :loading="cerrar.isPending.value"
        @click="confirmarCierre"
      />
    </template>
  </v-dialog>
</template>
