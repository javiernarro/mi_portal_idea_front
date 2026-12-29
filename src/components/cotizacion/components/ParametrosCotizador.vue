<script setup lang="ts">
// Parámetros del cotizador (Javier y Felipe): tarifa del instructor, márgenes, textos del formato y
// catálogo de gastos de viaje. Cada cambio queda en la bitácora.
import { reactive, ref, watch } from 'vue'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { mensajeError, mensajeOk, mensajeWarning } from '@/helper/mensajes'
import {
  dinero,
  getBitacoraConfig,
  getConceptos,
  getParametros,
  guardarConcepto,
  mensajeDe,
  putParametros,
  type IConcepto,
} from '../services/cotizacion'

const queryClient = useQueryClient()
const seccion = ref<'costeo' | 'formato' | 'gastos' | 'bitacora'>('costeo')
const { data: parametros } = useQuery({
  queryKey: ['cotizaciones', 'parametros'],
  queryFn: getParametros,
})
const { data: conceptos, isLoading: cargandoConceptos } = useQuery({
  queryKey: ['cotizaciones', 'conceptos'],
  queryFn: getConceptos,
})
const { data: bitacora } = useQuery({
  queryKey: ['cotizaciones', 'bitacora-config'],
  queryFn: getBitacoraConfig,
  enabled: () => seccion.value === 'bitacora',
})

const NUMEROS = [
  {
    clave: 'tarifaInstructorUsdHora',
    texto: 'Tarifa del instructor (USD por hora)',
    min: 0,
    max: 10000,
    dec: 2,
  },
  { clave: 'contingenciaPct', texto: 'Contingencia (%) sobre gastos', min: 0, max: 100, dec: 2 },
  { clave: 'margenPct', texto: 'Margen (%) sobre gastos', min: 0, max: 95, dec: 2 },
  { clave: 'redondeoUsd', texto: 'Redondeo hacia arriba (USD)', min: 1, max: 100000, dec: 0 },
  { clave: 'vigenciaDias', texto: 'Vigencia por defecto (días)', min: 1, max: 180, dec: 0 },
  {
    clave: 'alertaTcPct',
    texto: 'Alerta si el tipo de cambio varía más de (%)',
    min: 0.1,
    max: 50,
    dec: 1,
  },
] as const
const TEXTOS = [
  { clave: 'razonSocial', texto: 'Razón social (contacto)' },
  { clave: 'telefono', texto: 'Teléfono' },
  { clave: 'correo', texto: 'Correo' },
  { clave: 'direccion', texto: 'Dirección' },
  { clave: 'ciudad', texto: 'Ciudad' },
  { clave: 'estado', texto: 'Estado' },
  { clave: 'pais', texto: 'País del cliente' },
  { clave: 'pieContacto', texto: 'Pie: título' },
  { clave: 'pieTelefono', texto: 'Pie: teléfono' },
  { clave: 'pieCorreo', texto: 'Pie: correo' },
  { clave: 'pieDireccion', texto: 'Pie: dirección' },
  { clave: 'departamentoCentro', texto: 'Departamento del Centro de Entrenamiento (instructores)' },
] as const
const LARGOS = [
  { clave: 'evaluacion', texto: 'Evaluación' },
  { clave: 'incluye', texto: 'El costo incluye' },
  { clave: 'condicion1', texto: 'Condición 1' },
  { clave: 'condicion2', texto: 'Condición 2' },
  { clave: 'condicion3', texto: 'Condición 3' },
  { clave: 'condicion5', texto: 'Condición 5' },
] as const

const valores = reactive<Record<string, string | number | null>>({})
watch(
  parametros,
  (p) => {
    if (!p) return
    for (const n of NUMEROS) valores[n.clave] = Number(p[n.clave] ?? 0)
    for (const t of [...TEXTOS, ...LARGOS]) valores[t.clave] = p[t.clave] ?? ''
  },
  { immediate: true },
)
const guardando = ref(false)
const guardar = async () => {
  for (const n of NUMEROS)
    if (valores[n.clave] === null || valores[n.clave] === undefined)
      return mensajeWarning(`Indica «${n.texto}».`)
  guardando.value = true
  try {
    mensajeOk(await putParametros({ ...valores }))
    queryClient.invalidateQueries({ queryKey: ['cotizaciones'] })
    queryClient.invalidateQueries({ queryKey: ['cotizacionesCatalogos'] })
  } catch (e) {
    mensajeError(mensajeDe(e))
  } finally {
    guardando.value = false
  }
}

// Catálogo de gastos
const UNIDADES = [
  { id: 'viaje', texto: 'Por viaje' },
  { id: 'noche', texto: 'Por noche' },
  { id: 'dia', texto: 'Por día' },
  { id: 'servicio', texto: 'Por servicio' },
  { id: 'participante', texto: 'Por participante' },
  { id: 'pieza', texto: 'Por pieza' },
]
const vacio = () => ({
  id: null as number | null,
  seccion: 'Viaje' as 'Viaje' | 'Shop',
  nombre: '',
  destino: '',
  unidad: 'viaje',
  porPersona: true,
  tarifaMxn: 0,
  orden: 0,
  activo: true,
})
const concepto = reactive(vacio())
const dialogo = ref(false)
const abrir = (c?: IConcepto) => {
  Object.assign(concepto, vacio())
  if (c)
    Object.assign(concepto, {
      id: c.id,
      seccion: c.seccion,
      nombre: c.nombre,
      destino: c.destino ?? '',
      unidad: c.unidad,
      porPersona: !!c.porPersona,
      tarifaMxn: Number(c.tarifaMxn),
      orden: c.orden,
      activo: !!c.activo,
    })
  dialogo.value = true
}
const guardarC = async () => {
  if (concepto.nombre.trim().length < 2) return mensajeWarning('Escribe el nombre del concepto.')
  try {
    const { id, ...d } = concepto
    mensajeOk(
      await guardarConcepto(id, {
        ...d,
        destino: d.destino.trim() || null,
        tarifaMxn: Number(d.tarifaMxn) || 0,
      }),
    )
    queryClient.invalidateQueries({ queryKey: ['cotizaciones', 'conceptos'] })
    queryClient.invalidateQueries({ queryKey: ['cotizacionesCatalogos'] })
    dialogo.value = false
  } catch (e) {
    mensajeError(mensajeDe(e))
  }
}
const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })
</script>

<template>
  <nav
    class="inline-flex flex-wrap items-center gap-1 bg-neutral-50 dark:bg-zinc-800 p-1 rounded-lg border border-neutral-200/70 dark:border-zinc-700 mb-3"
    role="tablist"
    aria-label="Parámetros"
  >
    <button
      v-for="o in [
        { id: 'costeo', texto: 'Costeo' },
        { id: 'formato', texto: 'Textos del formato' },
        { id: 'gastos', texto: 'Catálogo de gastos' },
        { id: 'bitacora', texto: 'Bitácora de cambios' },
      ] as const"
      :key="o.id"
      type="button"
      role="tab"
      :aria-selected="seccion === o.id"
      class="rounded-md px-2.5 py-1 text-xs! font-medium transition-colors duration-150 cursor-pointer"
      :class="
        seccion === o.id
          ? 'bg-white text-neutral-900 shadow-2xs dark:bg-zinc-700 dark:text-zinc-50'
          : 'text-neutral-700 hover:bg-white dark:text-zinc-300 dark:hover:bg-zinc-700'
      "
      @click="seccion = o.id"
    >
      {{ o.texto }}
    </button>
  </nav>

  <v-skeleton
    v-if="!parametros && (seccion === 'costeo' || seccion === 'formato')"
    width="100%"
    height="16rem"
  />

  <form
    v-else-if="seccion === 'costeo'"
    class="flex flex-col gap-4 max-w-3xl"
    @submit.prevent="guardar"
  >
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div v-for="n in NUMEROS" :key="n.clave">
        <label :for="`par-${n.clave}`">{{ n.texto }}</label>
        <v-inputnumber
          :inputId="`par-${n.clave}`"
          fluid
          v-model="valores[n.clave] as number"
          :min="n.min"
          :max="n.max"
          :minFractionDigits="0"
          :maxFractionDigits="n.dec"
        />
      </div>
    </div>
    <p class="m-0 text-xs! text-neutral-500 dark:text-zinc-400">
      Precio = horas × tarifa + (gastos ÷ tipo de cambio + contingencia) ÷ (1 − margen), redondeado
      hacia arriba. Las cotizaciones ya enviadas conservan los valores con los que salieron.
    </p>
    <div class="flex justify-end">
      <v-button type="submit" icon="pi pi-save" label="Guardar" :loading="guardando" />
    </div>
  </form>

  <form v-else-if="seccion === 'formato'" class="flex flex-col gap-4" @submit.prevent="guardar">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div v-for="t in TEXTOS" :key="t.clave">
        <label :for="`par-${t.clave}`">{{ t.texto }}</label>
        <v-inputtext
          :id="`par-${t.clave}`"
          fluid
          v-model="valores[t.clave] as string"
          maxlength="300"
        />
      </div>
      <div v-for="t in LARGOS" :key="t.clave" class="md:col-span-2">
        <label :for="`par-${t.clave}`">{{ t.texto }}</label>
        <v-textarea
          :id="`par-${t.clave}`"
          fluid
          autoResize
          rows="2"
          v-model="valores[t.clave] as string"
          maxlength="2000"
        />
      </div>
    </div>
    <p class="m-0 text-xs! text-neutral-500 dark:text-zinc-400">
      La condición 4 (vigencia) se escribe sola con los días de cada cotización.
    </p>
    <div class="flex justify-end">
      <v-button type="submit" icon="pi pi-save" label="Guardar" :loading="guardando" />
    </div>
  </form>

  <v-datatable
    v-else-if="seccion === 'gastos'"
    :value="conceptos ?? []"
    showGridlines
    size="small"
    class="p-datatable-sm"
    :loading="cargandoConceptos"
  >
    <template #header>
      <div class="flex flex-wrap items-center gap-3">
        <span class="text-xs! text-neutral-500 dark:text-zinc-400"
          >Tarifas de referencia en MXN. Al cotizar se proponen y se corrigen con el precio de
          Concur del día.</span
        >
        <v-button
          class="ml-auto"
          icon="pi pi-plus"
          label="Agregar concepto"
          size="small"
          @click="abrir()"
        />
      </div>
    </template>
    <template #empty>No se encontraron datos.</template>
    <v-column field="seccion" header="Sección" sortable />
    <v-column field="nombre" header="Concepto" sortable />
    <v-column field="destino" header="Destino" sortable>
      <template #body="{ data }: { data: IConcepto }">{{ data.destino || 'Cualquiera' }}</template>
    </v-column>
    <v-column header="Unidad">
      <template #body="{ data }: { data: IConcepto }"
        >{{ UNIDADES.find((u) => u.id === data.unidad)?.texto
        }}{{ data.porPersona ? ' · por persona' : '' }}</template
      >
    </v-column>
    <v-column header="Tarifa MXN" sortable sortField="tarifaMxn">
      <template #body="{ data }: { data: IConcepto }"
        ><span class="tabular-nums">{{ dinero(data.tarifaMxn) }}</span></template
      >
    </v-column>
    <v-column header="Estatus">
      <template #body="{ data }: { data: IConcepto }"
        ><v-tag
          :value="data.activo ? 'Activo' : 'Inactivo'"
          :severity="data.activo ? 'success' : 'secondary'"
          class="w-full"
      /></template>
    </v-column>
    <v-column header="Acciones">
      <template #body="{ data }: { data: IConcepto }">
        <div class="flex justify-center">
          <v-button
            icon="pi pi-pencil"
            severity="warn"
            size="small"
            v-tooltip.top="'Modificar'"
            aria-label="Modificar"
            @click="abrir(data)"
          />
        </div>
      </template>
    </v-column>
  </v-datatable>

  <v-datatable
    v-else
    :value="bitacora ?? []"
    showGridlines
    size="small"
    class="p-datatable-sm"
    paginator
    :rows="20"
    :rowsPerPageOptions="[20, 50, 100]"
  >
    <template #empty>Sin cambios registrados.</template>
    <v-column header="Fecha"
      ><template #body="{ data }">{{ fechaHora(data.fecha) }}</template></v-column
    >
    <v-column field="tabla" header="Qué" />
    <v-column field="accion" header="Acción" />
    <v-column field="detalle" header="Detalle" bodyClass="break-words" />
    <v-column field="nombre" header="Usuario" />
  </v-datatable>

  <v-dialog
    v-model:visible="dialogo"
    modal
    :header="concepto.id ? 'Modificar concepto' : 'Agregar concepto'"
    :style="{ width: '36rem' }"
  >
    <form class="grid grid-cols-1 md:grid-cols-2 gap-3" @submit.prevent="guardarC">
      <div>
        <label for="con-seccion">Sección</label>
        <v-select
          inputId="con-seccion"
          fluid
          v-model="concepto.seccion"
          :options="['Viaje', 'Shop']"
        />
      </div>
      <div>
        <label for="con-unidad">Unidad</label>
        <v-select
          inputId="con-unidad"
          fluid
          v-model="concepto.unidad"
          :options="UNIDADES"
          optionLabel="texto"
          optionValue="id"
        />
      </div>
      <div class="md:col-span-2">
        <label for="con-nombre">Concepto</label>
        <v-inputtext id="con-nombre" fluid v-model="concepto.nombre" maxlength="120" />
      </div>
      <div>
        <label for="con-destino">Destino (vacío = cualquiera)</label>
        <v-inputtext id="con-destino" fluid v-model="concepto.destino" maxlength="100" />
      </div>
      <div>
        <label for="con-tarifa">Tarifa MXN</label>
        <v-inputnumber
          inputId="con-tarifa"
          fluid
          v-model="concepto.tarifaMxn"
          :min="0"
          :max="10000000"
          mode="decimal"
          :minFractionDigits="2"
        />
      </div>
      <div>
        <label for="con-orden">Orden</label>
        <v-inputnumber inputId="con-orden" fluid v-model="concepto.orden" :min="0" :max="9999" />
      </div>
      <div class="flex flex-col gap-2 justify-end">
        <div class="flex items-center gap-2">
          <v-toggleswitch inputId="con-persona" v-model="concepto.porPersona" /><label
            for="con-persona"
            >Por persona que viaja</label
          >
        </div>
        <div class="flex items-center gap-2">
          <v-toggleswitch inputId="con-activo" v-model="concepto.activo" /><label for="con-activo"
            >Activo</label
          >
        </div>
      </div>
      <div class="md:col-span-2 flex justify-end gap-3">
        <v-button type="button" label="Cancelar" severity="secondary" @click="dialogo = false" />
        <v-button type="submit" icon="pi pi-save" label="Guardar" />
      </div>
    </form>
  </v-dialog>
</template>
