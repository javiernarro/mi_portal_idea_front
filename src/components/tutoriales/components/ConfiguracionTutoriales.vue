<script setup lang="ts">
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EstadoPunto from '@/components/comunes/EstadoPunto.vue'
// Activación y exentos (Javier, 22-dic-2026). Nada se bloquea hasta que se calculan y guardan los exentos
// y se activan los tutoriales; aplican desde la fecha indicada (4-ene-2027).
import { ref, watch } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import moment from 'moment'
import type { AxiosError } from 'axios'
import { mensajeError, mensajeOk, pregunta } from '@/helper/mensajes'
import { FilterMatchMode } from '@primevue/core/api'
import {
  deleteExento,
  getConfiguracion,
  getExentos,
  postBuscarPersonas,
  postExentos,
  postPropuestaExentos,
  postQuitarExentos,
  type ResultadoQuitarExentos,
  putConfiguracion,
  type PersonaExenta,
} from '../services/tutoriales'

const { data: config, refetch: refetchConfig } = useQuery({ queryKey: ['configTutoriales'], queryFn: getConfiguracion })
const { data: exentos, refetch: refetchExentos, isLoading: cargandoExentos } = useQuery({ queryKey: ['exentosTutoriales'], queryFn: getExentos })

const opcionesActivo = [
  { item: 'Activos', value: true },
  { item: 'Apagados', value: false },
]
const filtroExentos = ref({ global: { value: null as string | null, matchMode: FilterMatchMode.CONTAINS } })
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
  pregunta('¿Estás seguro?', `${p.nombre} tendrá que ver su inducción.`).then(async () => {
    await deleteExento(p.empleadoId!)
    await Promise.all([refetchExentos(), refetchConfig()])
  })

// ---------- Quitar exención por lista (Javier, 27-dic-2026: quien no asistió al webinar) ----------
const listaNumeros = ref('')
const quitandoLista = ref(false)
const resultadoLista = ref<ResultadoQuitarExentos | null>(null)
const cuantosNumeros = () => new Set(listaNumeros.value.split(/[\s,;]+/).filter((n) => /^\d+$/.test(n))).size
const quitarLista = () =>
  pregunta('¿Quitar la exención?', `${cuantosNumeros()} números: quien esté exento tendrá que ver su inducción.`).then(async () => {
    quitandoLista.value = true
    try {
      resultadoLista.value = await postQuitarExentos(listaNumeros.value)
      listaNumeros.value = ''
      mensajeOk(`Exención quitada a ${resultadoLista.value.quitados.length} personas`)
      await Promise.all([refetchExentos(), refetchConfig()])
    } catch (e) {
      mensajeError(textoError(e, 'No se pudo quitar la exención.'))
    } finally {
      quitandoLista.value = false
    }
  })

const fechaCorta = (f?: string | null) => (f ? moment(f).format('DD/MM/YYYY HH:mm') : '')
</script>

<template>
  <div class="grid grid-cols-1 gap-5">
    <v-fieldset legend="Activación">
      <div class="grid grid-cols-12 gap-3 items-end">
        <div class="col-span-3">
          <label for="tc-fecha">Fecha de aplicación</label>
          <v-datepicker inputId="tc-fecha" fluid showIcon v-model="fecha" dateFormat="dd/mm/yy" />
        </div>
        <div class="col-span-3">
          <label for="tc-activo">Tutoriales obligatorios</label>
          <v-select inputId="tc-activo" fluid v-model="activo" :options="opcionesActivo" optionLabel="item" optionValue="value" />
        </div>
        <div class="col-span-2">
          <v-button icon="pi pi-save" label="Guardar" size="small" class="w-full" @click="guardarConfig" />
        </div>
      </div>
      <p class="mb-0">
        Estado actual: <strong>{{ config?.activo ? 'activos' : 'apagados' }}</strong> · {{ config?.exentos ?? 0 }} exentos. Para
        activarlos primero guarda los exentos.
      </p>
    </v-fieldset>

    <v-fieldset legend="Calcular exentos">
      <div class="flex flex-wrap justify-between items-center gap-3">
        <p class="m-0">
          Propone a quienes ya iniciaron sesión antes de la fecha de aplicación (registro de sesiones desde el 23-nov-2026). No
          guarda nada hasta que confirmes.
        </p>
        <v-button icon="pi pi-calculator" label="Calcular exentos" size="small" :loading="calculando" @click="calcular" />
      </div>
      <template v-if="propuesta">
        <v-datatable
          v-model:selection="elegidos"
          :value="propuesta"
          dataKey="id"
          showGridlines
          size="small"
          class="p-datatable-sm mt-3"
          responsiveLayout="scroll"
          paginator
          :rows="FILAS_POR_PAGINA"
          :rowsPerPageOptions="OPCIONES_FILAS"
        >
          <template #empty> No se encontraron datos. </template>
          <v-column selectionMode="multiple" />
          <v-column field="numero" header="Número de empleado" sortable />
          <v-column field="nombre" header="Nombre" sortable />
          <v-column field="perfil" header="Perfil" sortable />
          <v-column field="primeraSesion" header="Primera sesión" sortable>
            <template #body="{ data }">{{ fechaCorta(data.primeraSesion) }}</template>
          </v-column>
          <v-column field="yaExento" header="Ya exento" sortable>
            <template #body="{ data }">
              <EstadoPunto :valor="data.yaExento" />
            </template>
          </v-column>
        </v-datatable>
        <div class="flex justify-end gap-3 mt-3">
          <v-button icon="pi pi-times" label="Cancelar" severity="danger" size="small" text @click="propuesta = null" />
          <v-button
            icon="pi pi-save"
            :label="`Guardar ${elegidos.length} exentos`"
            size="small"
            :disabled="!elegidos.length"
            @click="guardarPropuesta"
          />
        </div>
      </template>
    </v-fieldset>

    <v-fieldset legend="Exentos guardados">
      <v-datatable
        :value="exentos ?? []"
        :loading="cargandoExentos"
        dataKey="empleadoId"
        showGridlines
        size="small"
        class="p-datatable-sm"
        responsiveLayout="scroll"
        v-model:filters="filtroExentos"
        :globalFilterFields="['numero', 'nombre', 'perfil', 'motivo']"
        paginator
        :rows="FILAS_POR_PAGINA"
        :rowsPerPageOptions="OPCIONES_FILAS"
      >
        <template #header>
          <div class="grid grid-cols-12 gap-3 items-end">
            <div class="col-span-3">
              <v-iconfield>
                <v-inputicon>
                  <i class="pi pi-search" />
                </v-inputicon>
                <v-inputtext fluid v-model="filtroExentos['global'].value" placeholder="Buscar..." />
              </v-iconfield>
            </div>
            <div class="col-span-4">
              <v-floatlabel variant="on">
                <v-autocomplete
                  inputId="tc-persona"
                  fluid
                  v-model="persona"
                  :suggestions="sugerencias"
                  optionLabel="nombre"
                  @complete="buscar"
                >
                  <template #option="{ option }">{{ option.nombre }} · {{ option.numero }} · {{ option.perfil }}</template>
                </v-autocomplete>
                <label for="tc-persona">Agregar persona</label>
              </v-floatlabel>
            </div>
            <div class="col-span-3">
              <v-floatlabel variant="on">
                <v-inputtext id="tc-motivo" fluid v-model="motivo" maxlength="200" />
                <label for="tc-motivo">Motivo</label>
              </v-floatlabel>
            </div>
            <div class="col-span-2">
              <v-button icon="pi pi-plus" label="Agregar" size="small" class="w-full" :disabled="!persona?.id" @click="agregar" />
            </div>
          </div>
        </template>
        <template #empty> No se encontraron datos. </template>
        <template #loading>
          <div class="flex flex-col items-center justify-center">
            <v-progressspinner />
          </div>
        </template>
        <v-column field="numero" header="Número de empleado" sortable />
        <v-column field="nombre" header="Nombre" sortable />
        <v-column field="perfil" header="Perfil" sortable />
        <v-column field="motivo" header="Motivo" sortable />
        <v-column field="fecha" header="Desde" sortable>
          <template #body="{ data }">{{ fechaCorta(data.fecha) }}</template>
        </v-column>
        <v-column header="Acciones">
          <template #body="{ data }">
            <div class="flex gap-2 justify-center">
              <v-button icon="pi pi-trash" severity="danger" size="small" v-tooltip.top="'Quitar de exentos'" @click="quitar(data)" />
            </div>
          </template>
        </v-column>
      </v-datatable>
    </v-fieldset>

    <v-fieldset legend="Quitar exención por lista">
      <div class="grid grid-cols-1 gap-3">
        <p class="m-0">
          Pega los números de empleado (uno por renglón, o separados por coma), por ejemplo quienes no asistieron al
          webinar. Quien esté exento tendrá que ver su inducción y aprobar la evaluación.
        </p>
        <v-textarea v-model="listaNumeros" rows="4" fluid autoResize aria-label="Números de empleado" placeholder="30001234" />
        <div class="flex justify-end">
          <v-button
            icon="pi pi-user-minus"
            :label="`Quitar exención (${cuantosNumeros()})`"
            size="small"
            severity="danger"
            :disabled="!cuantosNumeros()"
            :loading="quitandoLista"
            @click="quitarLista"
          />
        </div>
        <div v-if="resultadoLista" class="grid grid-cols-1 gap-1 text-sm!">
          <span><strong>{{ resultadoLista.quitados.length }}</strong> ya no están exentos.</span>
          <span v-if="resultadoLista.noEranExentos.length">
            {{ resultadoLista.noEranExentos.length }} no estaban exentos:
            {{ resultadoLista.noEranExentos.map((x) => `${x.numero} ${x.nombre}`).join(', ') }}
          </span>
          <span v-if="resultadoLista.noEncontrados.length" class="text-red-600 dark:text-red-400">
            No se encontraron: {{ resultadoLista.noEncontrados.join(', ') }}
          </span>
        </div>
      </div>
    </v-fieldset>
  </div>
</template>

<style scoped></style>
