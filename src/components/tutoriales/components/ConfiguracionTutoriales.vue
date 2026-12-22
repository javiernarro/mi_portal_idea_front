<script setup lang="ts">
// Activación y exentos (Javier, 22-dic-2026). Nada se bloquea hasta que se calculan y guardan los exentos
// y se activan los tutoriales; aplican desde la fecha indicada (4-ene-2027).
import { ref, watch } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import moment from 'moment'
import type { AxiosError } from 'axios'
import { mensajeError, mensajeOk, pregunta } from '@/helper/mensajes'
import {
  deleteExento,
  getConfiguracion,
  getExentos,
  postBuscarPersonas,
  postExentos,
  postPropuestaExentos,
  putConfiguracion,
  type PersonaExenta,
} from '../services/tutoriales'

const { data: config, refetch: refetchConfig } = useQuery({ queryKey: ['configTutoriales'], queryFn: getConfiguracion })
const { data: exentos, refetch: refetchExentos, isLoading: cargandoExentos } = useQuery({ queryKey: ['exentosTutoriales'], queryFn: getExentos })

const activo = ref(false)
const fecha = ref<Date | null>(null)
watch(
  config,
  (c) => {
    if (!c) return
    activo.value = c.activo
    fecha.value = moment(c.fechaAplicacion).toDate()
  },
  { immediate: true },
)

const textoError = (e: unknown, def: string) => {
  const d = (e as AxiosError).response?.data as { errors?: { message: string }[] } | undefined
  return d?.errors?.[0]?.message || def
}

const guardarConfig = async () => {
  if (!fecha.value) return mensajeError('Elige la fecha de aplicación.')
  const texto = activo.value
    ? `Desde el ${moment(fecha.value).format('DD/MM/YYYY')}, quien no esté exento deberá ver sus tutoriales y aprobar la evaluación antes de usar el portal.`
    : 'Nadie quedará bloqueado por tutoriales.'
  await pregunta(activo.value ? '¿Activar los tutoriales?' : '¿Apagar los tutoriales?', texto)
  try {
    await putConfiguracion(activo.value, moment(fecha.value).format('YYYY-MM-DD'))
    mensajeOk('Configuración guardada')
  } catch (e) {
    mensajeError(textoError(e, 'No se pudo guardar.'))
  } finally {
    await refetchConfig()
  }
}

// ---------- Propuesta de exentos (solo lectura hasta confirmar) ----------
const propuesta = ref<PersonaExenta[] | null>(null)
const elegidos = ref<PersonaExenta[]>([])
const calculando = ref(false)
const calcular = async () => {
  if (!fecha.value) return mensajeError('Elige la fecha de aplicación.')
  calculando.value = true
  try {
    const r = await postPropuestaExentos(moment(fecha.value).format('YYYY-MM-DD'))
    propuesta.value = r.personas
    elegidos.value = r.personas.filter((p) => !p.yaExento)
  } catch (e) {
    mensajeError(textoError(e, 'No se pudo calcular.'))
  } finally {
    calculando.value = false
  }
}
const guardarPropuesta = async () => {
  if (!elegidos.value.length) return
  await pregunta('¿Guardar exentos?', `${elegidos.value.length} personas no tendrán que ver la inducción.`)
  try {
    await postExentos(
      elegidos.value.map((p) => p.id!),
      'Ya usaba el portal antes de la fecha de aplicación',
    )
    mensajeOk('Exentos guardados')
    propuesta.value = null
    await Promise.all([refetchExentos(), refetchConfig()])
  } catch (e) {
    mensajeError(textoError(e, 'No se pudieron guardar.'))
  }
}

// ---------- Agregar o quitar a mano ----------
const sugerencias = ref<PersonaExenta[]>([])
const persona = ref<PersonaExenta | null>(null)
const motivo = ref('')
const buscar = async (e: { query: string }) => {
  if (e.query.trim().length < 2) return (sugerencias.value = [])
  try {
    sugerencias.value = await postBuscarPersonas(e.query.trim())
  } catch {
    sugerencias.value = []
  }
}
const agregar = async () => {
  if (!persona.value?.id) return
  try {
    await postExentos([persona.value.id], motivo.value.trim() || null)
    mensajeOk('Persona agregada como exenta')
    persona.value = null
    motivo.value = ''
    await Promise.all([refetchExentos(), refetchConfig()])
  } catch (e) {
    mensajeError(textoError(e, 'No se pudo agregar.'))
  }
}
const quitar = (p: PersonaExenta) =>
  pregunta('¿Quitar de exentos?', `${p.nombre} tendrá que ver su inducción.`).then(async () => {
    await deleteExento(p.empleadoId!)
    await Promise.all([refetchExentos(), refetchConfig()])
  })

const fechaCorta = (f?: string | null) => (f ? moment(f).format('DD/MM/YYYY HH:mm') : '')
</script>

<template>
  <div class="flex flex-col gap-6">
    <section class="flex flex-col gap-3">
      <h3 class="m-0 text-base! font-semibold">Activación</h3>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <div class="flex flex-col gap-1">
          <label for="tc-fecha" class="text-sm! font-medium">Fecha de aplicación</label>
          <v-datepicker inputId="tc-fecha" v-model="fecha" showIcon dateFormat="dd/mm/yy" />
        </div>
        <div class="flex items-center gap-2 pb-2">
          <v-toggleswitch inputId="tc-activo" v-model="activo" />
          <label for="tc-activo" class="text-sm!">Tutoriales obligatorios</label>
        </div>
        <v-button label="Guardar" icon="pi pi-check" class="self-end" @click="guardarConfig" />
      </div>
      <small class="text-neutral-500 dark:text-zinc-400">
        Estado actual: {{ config?.activo ? 'activos' : 'apagados' }} · {{ config?.exentos ?? 0 }} exentos. Para activarlos primero
        guarda los exentos.
      </small>
    </section>

    <section class="flex flex-col gap-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="m-0 text-base! font-semibold">Calcular exentos</h3>
        <v-button label="Calcular exentos" icon="pi pi-calculator" size="small" outlined :loading="calculando" @click="calcular" />
      </div>
      <p class="m-0 text-sm! text-neutral-600 dark:text-zinc-300">
        Propone a quienes ya iniciaron sesión antes de la fecha de aplicación (registro de sesiones desde el 23-nov-2026). No guarda
        nada hasta que confirmes.
      </p>
      <template v-if="propuesta">
        <v-datatable v-model:selection="elegidos" :value="propuesta" dataKey="id" size="small" paginator :rows="10" stripedRows>
          <template #empty>Nadie cumple la regla.</template>
          <v-column selectionMode="multiple" style="width: 3rem" />
          <v-column field="numero" header="Número" />
          <v-column field="nombre" header="Nombre" />
          <v-column field="perfil" header="Perfil" />
          <v-column header="Primera sesión"><template #body="{ data }">{{ fechaCorta(data.primeraSesion) }}</template></v-column>
          <v-column header=""><template #body="{ data }"><v-tag v-if="data.yaExento" value="Ya exento" severity="secondary" /></template></v-column>
        </v-datatable>
        <div class="flex justify-end gap-2">
          <v-button label="Cancelar" text severity="secondary" @click="propuesta = null" />
          <v-button :label="`Guardar ${elegidos.length} exentos`" icon="pi pi-check" :disabled="!elegidos.length" @click="guardarPropuesta" />
        </div>
      </template>
    </section>

    <section class="flex flex-col gap-3">
      <h3 class="m-0 text-base! font-semibold">Exentos guardados</h3>
      <div class="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-end">
        <div class="flex flex-col gap-1">
          <label for="tc-persona" class="text-sm! font-medium">Agregar persona</label>
          <v-autocomplete inputId="tc-persona" v-model="persona" :suggestions="sugerencias" optionLabel="nombre" placeholder="Nombre o número de empleado" @complete="buscar">
            <template #option="{ option }">{{ option.nombre }} · {{ option.numero }} · {{ option.perfil }}</template>
          </v-autocomplete>
        </div>
        <div class="flex flex-col gap-1">
          <label for="tc-motivo" class="text-sm! font-medium">Motivo (opcional)</label>
          <v-inputtext id="tc-motivo" v-model="motivo" maxlength="200" />
        </div>
        <v-button label="Agregar" icon="pi pi-plus" :disabled="!persona?.id" @click="agregar" />
      </div>
      <v-datatable :value="exentos ?? []" :loading="cargandoExentos" size="small" paginator :rows="10" dataKey="empleadoId" stripedRows>
        <template #empty>Todavía no hay exentos.</template>
        <v-column field="numero" header="Número" />
        <v-column field="nombre" header="Nombre" />
        <v-column field="perfil" header="Perfil" />
        <v-column field="motivo" header="Motivo" />
        <v-column header="Desde"><template #body="{ data }">{{ fechaCorta(data.fecha) }}</template></v-column>
        <v-column header="" style="width: 4rem">
          <template #body="{ data }">
            <v-button icon="pi pi-trash" text rounded size="small" severity="danger" aria-label="Quitar" @click="quitar(data)" />
          </template>
        </v-column>
      </v-datatable>
    </section>
  </div>
</template>
