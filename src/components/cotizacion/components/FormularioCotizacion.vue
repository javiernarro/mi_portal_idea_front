<script setup lang="ts">
// Crear o editar una cotización (Javier, 23-dic-2026). Formulario a la izquierda y resumen fijo a la derecha
// (idea de Refero); el precio del resumen es una estimación: el servidor lo recalcula al guardar.
import { computed, reactive, ref, watch } from 'vue'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { verificarPermiso } from '@/guards/verificarPermiso'
import { mensajeError, mensajeOk, mensajeWarning } from '@/helper/mensajes'
import {
  dinero,
  estimarCosteo,
  getCatalogos,
  getTipoCambio,
  mensajeDe,
  postAgenda,
  postCotizacion,
  postSugerirGastos,
  putCotizacion,
  type ICotizacion,
  type ICotizacionEntrada,
  type IRenglon,
  type Moneda,
} from '../services/cotizacion'

const props = defineProps<{ cotizacion?: ICotizacion | null }>()
const emit = defineEmits<{ guardada: [id: number] }>()
const visible = defineModel<boolean>('visible', { default: false })
const queryClient = useQueryClient()
const verCosteo = verificarPermiso('Cotizaciones.Costeo')

const { data: cat } = useQuery({
  queryKey: ['cotizacionesCatalogos'],
  queryFn: getCatalogos,
  enabled: visible,
})
const { data: tc } = useQuery({
  queryKey: ['cotizacionesTipoCambio'],
  queryFn: getTipoCambio,
  enabled: visible,
})

const hoyIso = () => new Date().toLocaleDateString('en-CA')
const aFecha = (iso: string | null | undefined) => (iso ? new Date(`${iso}T12:00:00`) : null)
const aIso = (d: Date | null | undefined) => (d ? d.toLocaleDateString('en-CA') : null)

const vacio = (): ICotizacionEntrada => ({
  empresaId: 0,
  contactoNombre: '',
  contactoCorreo: '',
  contactoTelefono: '',
  cartaId: null,
  cursoId: null,
  curso: '',
  modelos: '',
  horas: 40,
  fechaInicio: null,
  fechaFin: null,
  destino: '',
  lugar: 'Instalaciones designadas por el cliente.',
  sucursalId: null,
  participantes: 8,
  personasViajan: 1,
  instructorPrimarioId: null,
  instructorSecundarioId: null,
  moneda: 'USD',
  vigenciaDias: 15,
  objetivo: '',
  dirigidoA: '',
  requisito: '',
  ejecucionTexto: '',
  participantesTexto: '',
  aporteCliente: '',
  proximoSeguimiento: null,
  renglones: [],
})

const f = reactive<ICotizacionEntrada>(vacio())
const fechas = reactive<{ inicio: Date | null; fin: Date | null; seguimiento: Date | null }>({
  inicio: null,
  fin: null,
  seguimiento: null,
})
const avisosAgenda = ref<string[]>([])
const guardando = ref(false)

const cargar = () => {
  const c = props.cotizacion
  Object.assign(f, vacio())
  if (c) {
    for (const k of Object.keys(f) as (keyof ICotizacionEntrada)[]) {
      if (k in c)
        (f as Record<string, unknown>)[k] =
          (c as unknown as Record<string, unknown>)[k] ?? (vacio() as Record<string, unknown>)[k]
    }
    f.renglones = (c.renglones ?? []).map((r) => ({
      ...r,
      cantidad: Number(r.cantidad),
      precioMxn: Number(r.precioMxn),
    }))
  } else if (cat.value) f.vigenciaDias = cat.value.parametros.vigenciaDias
  fechas.inicio = aFecha(f.fechaInicio)
  fechas.fin = aFecha(f.fechaFin)
  fechas.seguimiento = aFecha(f.proximoSeguimiento)
  modelosElegidos.value = []
}
watch(visible, (v) => v && cargar(), { immediate: true })
watch(
  () => cat.value,
  (c) => c && !props.cotizacion && (f.vigenciaDias = c.parametros.vigenciaDias),
)

const empresaElegida = computed(() => cat.value?.empresas.find((e) => e.id === f.empresaId))
const tipo = computed(() =>
  !f.empresaId ? '' : f.empresaId === 4 ? 'Interna · CIKMM' : 'Externa · CEKMM',
)
const carta = computed(() => cat.value?.cartas.find((c) => c.id === f.cartaId))
const modelosCarta = computed(() =>
  (cat.value?.modelos ?? []).filter((m) => carta.value?.modelos.includes(m.id)),
)
const modelosElegidos = ref<number[]>([])

/** Al elegir la carta, sus textos llenan la cotización (se pueden ajustar). El temario no va en la cotización. */
const elegirCarta = (id: number | null) => {
  f.cartaId = id
  const c = carta.value
  if (!c) return
  f.curso = c.nombre
  f.cursoId = c.cursoId
  f.horas = c.horasBase
  f.modelos = c.modelosTexto ?? ''
  f.objetivo = c.objetivo
  f.dirigidoA = c.requerimientos?.replace(/^[-•]\s*/gm, '') ?? ''
  f.participantes = Math.min(f.participantes, c.maxParticipantes)
  f.participantesTexto = `${c.maxParticipantes} participantes máximo.`
  const lugar = (c.lugar ?? '')
    .replace(/^El cliente proporcionará:\s*/i, '')
    .replace(/^[-•]\s*/gm, '')
  f.aporteCliente = [
    'Permiso de Acceso para el instructor.',
    'Traslado de Instructor dentro del área de trabajo.',
    '',
    lugar,
    'Lugar de ejecución: Instalaciones designadas por el cliente.',
  ]
    .join('\n')
    .trim()
}
watch(modelosElegidos, (ids) => {
  if (!ids.length) return
  const nombres = (cat.value?.modelos ?? [])
    .filter((m) => ids.includes(m.id))
    .map((m) => m.nombre.split(' ').pop())
  f.modelos =
    nombres.length > 1
      ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`
      : (nombres[0] ?? '')
})

const maxParticipantes = computed(() => carta.value?.maxParticipantes ?? 500)
const instructoresSecundario = computed(() =>
  (cat.value?.instructores ?? []).filter((i) => i.id !== f.instructorPrimarioId),
)
const sucursales = computed(() =>
  (cat.value?.sucursales ?? []).filter(
    (s) => !f.empresaId || s.empresaId === f.empresaId || f.empresaId === 4,
  ),
)

// Las fechas sugieren el fin con los días del curso (una sesión de 8 h por día hábil)
watch(
  () => [fechas.inicio, f.horas] as const,
  ([ini]) => {
    if (!ini || fechas.fin) return
    const d = new Date(ini)
    let dias = Math.max(1, Math.ceil(f.horas / 8)) - 1
    while (dias > 0) {
      d.setDate(d.getDate() + 1)
      if (d.getDay() !== 0 && d.getDay() !== 6) dias--
    }
    fechas.fin = d
  },
)

// Empalmes de agenda de los instructores (solo aviso aquí; al aceptar, el primario se bloquea)
let ultimaAgenda = ''
watch(
  () =>
    [
      f.instructorPrimarioId,
      f.instructorSecundarioId,
      aIso(fechas.inicio),
      aIso(fechas.fin),
    ] as const,
  async ([p, s, ini, fin]) => {
    const clave = JSON.stringify([p, s, ini, fin])
    if (clave === ultimaAgenda) return
    ultimaAgenda = clave
    if (!ini || !fin || (!p && !s)) {
      avisosAgenda.value = []
      return
    }
    try {
      const r = await postAgenda({
        cotizacionId: props.cotizacion?.id ?? null,
        instructorPrimarioId: p,
        instructorSecundarioId: s,
        fechaInicio: ini,
        fechaFin: fin,
      })
      avisosAgenda.value = [...r.bloqueos, ...r.avisos]
    } catch {
      avisosAgenda.value = []
    }
  },
)

const proponerGastos = async () => {
  try {
    const sugeridos = await postSugerirGastos({
      horas: f.horas,
      participantes: f.participantes,
      personasViajan: f.personasViajan,
      destino: f.destino || null,
    })
    f.renglones = sugeridos
  } catch (e) {
    mensajeError(mensajeDe(e))
  }
}
const agregarConcepto = (id: number) => {
  const c = cat.value?.conceptos.find((x) => x.id === id)
  if (!c) return
  f.renglones.push({
    conceptoId: c.id,
    seccion: c.seccion,
    nombre: c.destino ? `${c.nombre} (${c.destino})` : c.nombre,
    unidad: c.unidad,
    cantidad: 1,
    precioMxn: Number(c.tarifaMxn),
    tarifaReferenciaMxn: Number(c.tarifaMxn),
    fuente: 'Referencia',
    fechaConcur: null,
  })
}
const conceptoAgregar = ref<number | null>(null)
watch(conceptoAgregar, (id) => {
  if (id) {
    agregarConcepto(id)
    conceptoAgregar.value = null
  }
})
const quitar = (i: number) => f.renglones.splice(i, 1)
const fechasConcur = reactive<Record<number, Date | null>>({})
const fechaConcurDe = (i: number, r: IRenglon) => fechasConcur[i] ?? aFecha(r.fechaConcur)

// Si la cotización ya se envió, conserva su tipo de cambio y sus parámetros
const base = computed(() => {
  const c = props.cotizacion
  if (c && c.estado !== 'Borrador') {
    return {
      tc: Number(c.tcValor) || null,
      tarifa: Number(c.tarifaInstructorUsd ?? 0),
      contingencia: Number(c.contingenciaPct ?? 0),
      margen: Number(c.margenPct ?? 0),
      redondeo: Number(c.redondeoUsd ?? 100),
    }
  }
  const p = cat.value?.parametros
  return {
    tc: tc.value?.valor ?? null,
    tarifa: p?.tarifa ?? 0,
    contingencia: p?.contingencia ?? 0,
    margen: p?.margen ?? 0,
    redondeo: p?.redondeo ?? 100,
  }
})
// Sin Cotizaciones.Costeo el servidor no manda tarifa ni márgenes: el precio se ve al guardar
const estimado = computed(() =>
  !verCosteo
    ? null
    : estimarCosteo({
        ...base.value,
        horas: f.horas,
        moneda: f.moneda as Moneda,
        renglones: f.renglones,
      }),
)
const tcTexto = computed(() => {
  const c = props.cotizacion
  if (c && c.estado !== 'Borrador')
    return { valor: c.tcValor, nota: c.tcFuente ?? '', ok: !!c.tcConfirmado }
  const t = tc.value
  if (!t) return { valor: null, nota: 'Consultando Banxico y DOF…', ok: false }
  return {
    valor: t.valor,
    nota: t.estado === 'Confirmado' ? t.fuente : t.detalle || t.fuente,
    ok: t.estado === 'Confirmado',
  }
})

const guardar = async () => {
  if (!f.empresaId) return mensajeWarning('Elige la empresa.')
  if (!f.curso || f.curso.length < 3)
    return mensajeWarning('Escribe el nombre del curso o elige una carta descriptiva.')
  if (f.participantes > maxParticipantes.value)
    return mensajeWarning(
      `La carta descriptiva admite máximo ${maxParticipantes.value} participantes.`,
    )
  const faltaConcur = f.renglones.findIndex((r, i) => r.fuente === 'Concur' && !fechaConcurDe(i, r))
  if (faltaConcur >= 0)
    return mensajeWarning(
      `Indica la fecha de consulta en Concur de "${f.renglones[faltaConcur]!.nombre}".`,
    )
  const datos: ICotizacionEntrada = {
    ...f,
    fechaInicio: aIso(fechas.inicio),
    fechaFin: aIso(fechas.fin),
    proximoSeguimiento: aIso(fechas.seguimiento),
    contactoCorreo: f.contactoCorreo || null,
    renglones: f.renglones.map((r, i) => ({
      conceptoId: r.conceptoId ?? null,
      seccion: r.seccion,
      nombre: r.nombre,
      unidad: r.unidad,
      cantidad: Number(r.cantidad) || 0,
      precioMxn: Number(r.precioMxn) || 0,
      fuente: r.fuente,
      fechaConcur: r.fuente === 'Concur' ? aIso(fechaConcurDe(i, r)) : null,
    })),
  }
  guardando.value = true
  try {
    const r = props.cotizacion
      ? await putCotizacion(props.cotizacion.id, datos)
      : await postCotizacion(datos)
    mensajeOk(r.mensaje)
    if (r.avisos?.length) mensajeWarning(`Revisa la agenda: ${r.avisos.join('; ')}`)
    queryClient.invalidateQueries({ queryKey: ['cotizaciones'] })
    visible.value = false
    emit('guardada', r.id)
  } catch (e) {
    mensajeError(mensajeDe(e))
  } finally {
    guardando.value = false
  }
}

const unidades: Record<string, string> = {
  viaje: 'viaje',
  noche: 'noche',
  dia: 'día',
  servicio: 'servicio',
  participante: 'participante',
  pieza: 'pieza',
}
const titulo = computed(() =>
  props.cotizacion
    ? `${props.cotizacion.folio}${props.cotizacion.estado !== 'Borrador' ? ` · revisión ${props.cotizacion.revision + 1}` : ''}`
    : 'Crear cotización',
)
const hoy = hoyIso()
</script>

<template>
  <v-dialog
    v-model:visible="visible"
    modal
    maximizable
    :header="titulo"
    :style="{ width: '92%', maxWidth: '1400px' }"
  >
    <v-skeleton v-if="!cat" width="100%" height="60vh" />
    <div v-else class="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-4">
      <form class="flex flex-col gap-4 min-w-0" @submit.prevent="guardar">
        <p
          v-if="cotizacion && cotizacion.estado !== 'Borrador'"
          class="m-0 text-sm! text-orange-700 dark:text-orange-300"
        >
          Esta cotización ya se envió. Al guardar se crea la revisión
          {{ cotizacion.revision + 1 }} y la anterior queda guardada. Conserva su tipo de cambio.
        </p>

        <v-fieldset legend="Cliente">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label for="cot-empresa">Empresa</label>
              <v-select
                inputId="cot-empresa"
                fluid
                filter
                v-model="f.empresaId"
                :options="cat.empresas"
                optionLabel="razonSocial"
                optionValue="id"
                placeholder="Elige la empresa"
              />
              <small v-if="tipo" class="text-neutral-500 dark:text-zinc-400"
                >Cliente {{ tipo }}</small
              >
            </div>
            <div>
              <label for="cot-contacto">Contacto del cliente</label>
              <v-inputtext id="cot-contacto" fluid v-model="f.contactoNombre" maxlength="150" />
            </div>
            <div>
              <label for="cot-correo">Correo del contacto</label>
              <v-inputtext
                id="cot-correo"
                fluid
                v-model="f.contactoCorreo"
                maxlength="150"
                type="email"
              />
            </div>
            <div>
              <label for="cot-telefono">Teléfono del contacto</label>
              <v-inputtext id="cot-telefono" fluid v-model="f.contactoTelefono" maxlength="40" />
            </div>
          </div>
        </v-fieldset>

        <v-fieldset legend="Curso">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label for="cot-carta">Carta descriptiva</label>
              <v-select
                inputId="cot-carta"
                fluid
                filter
                showClear
                :modelValue="f.cartaId"
                @update:modelValue="elegirCarta"
                :options="cat.cartas"
                optionLabel="nombre"
                optionValue="id"
                placeholder="Elige la familia de equipos"
              />
            </div>
            <div>
              <label for="cot-modelos-carta">Modelos de la carta (1 o 2)</label>
              <v-multiselect
                inputId="cot-modelos-carta"
                fluid
                v-model="modelosElegidos"
                :options="modelosCarta"
                optionLabel="nombre"
                optionValue="id"
                :selectionLimit="2"
                :disabled="!modelosCarta.length"
                placeholder="Opcional"
              />
            </div>
            <div>
              <label for="cot-curso">Nombre del curso</label>
              <v-inputtext id="cot-curso" fluid v-model="f.curso" maxlength="300" />
            </div>
            <div>
              <label for="cot-modelos">Modelos en el formato</label>
              <v-inputtext
                id="cot-modelos"
                fluid
                v-model="f.modelos"
                maxlength="200"
                placeholder="HD785 y HD1500"
              />
            </div>
            <div>
              <label for="cot-curso-cat">Curso del catálogo (para la capacitación)</label>
              <v-select
                inputId="cot-curso-cat"
                fluid
                filter
                showClear
                v-model="f.cursoId"
                :options="cat.cursos"
                optionLabel="nombre"
                optionValue="id"
                placeholder="Opcional"
              />
            </div>
            <div>
              <label for="cot-horas">Horas cotizadas</label>
              <v-inputnumber
                inputId="cot-horas"
                fluid
                v-model="f.horas"
                :min="1"
                :max="400"
                showButtons
                suffix=" h"
              />
              <small class="text-neutral-500 dark:text-zinc-400"
                >40 por defecto; el cliente puede pedir 32, 36, 16…</small
              >
            </div>
          </div>
        </v-fieldset>

        <v-fieldset legend="Ejecución">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label for="cot-inicio">Fecha de inicio</label>
              <v-datepicker
                inputId="cot-inicio"
                fluid
                showIcon
                showClear
                dateFormat="dd/mm/yy"
                v-model="fechas.inicio"
              />
            </div>
            <div>
              <label for="cot-fin">Fecha final</label>
              <v-datepicker
                inputId="cot-fin"
                fluid
                showIcon
                showClear
                dateFormat="dd/mm/yy"
                v-model="fechas.fin"
                :minDate="fechas.inicio ?? undefined"
              />
            </div>
            <div>
              <label for="cot-destino">Ciudad destino</label>
              <v-inputtext
                id="cot-destino"
                fluid
                v-model="f.destino"
                maxlength="100"
                placeholder="Hermosillo"
              />
            </div>
            <div>
              <label for="cot-sucursal">Sucursal (opcional)</label>
              <v-select
                inputId="cot-sucursal"
                fluid
                filter
                showClear
                v-model="f.sucursalId"
                :options="sucursales"
                optionLabel="nombre"
                optionValue="id"
              />
            </div>
            <div class="md:col-span-2">
              <label for="cot-lugar">Lugar de ejecución</label>
              <v-inputtext id="cot-lugar" fluid v-model="f.lugar" maxlength="300" />
            </div>
            <div>
              <label for="cot-primario">Instructor primario</label>
              <v-select
                inputId="cot-primario"
                fluid
                filter
                showClear
                v-model="f.instructorPrimarioId"
                :options="cat.instructores"
                optionLabel="nombre"
                optionValue="id"
              />
            </div>
            <div>
              <label for="cot-secundario">Instructor secundario</label>
              <v-select
                inputId="cot-secundario"
                fluid
                filter
                showClear
                v-model="f.instructorSecundarioId"
                :options="instructoresSecundario"
                optionLabel="nombre"
                optionValue="id"
                :disabled="!f.instructorPrimarioId"
              />
            </div>
            <div>
              <label for="cot-participantes">Participantes</label>
              <v-inputnumber
                inputId="cot-participantes"
                fluid
                v-model="f.participantes"
                :min="1"
                :max="maxParticipantes"
                showButtons
              />
            </div>
            <div>
              <label for="cot-viajan">Personas que viajan</label>
              <v-inputnumber
                inputId="cot-viajan"
                fluid
                v-model="f.personasViajan"
                :min="0"
                :max="10"
                showButtons
              />
            </div>
          </div>
          <ul
            v-if="avisosAgenda.length"
            class="mt-3 mb-0 pl-5 text-sm! text-orange-700 dark:text-orange-300"
          >
            <li v-for="a in avisosAgenda" :key="a">{{ a }}</li>
          </ul>
        </v-fieldset>

        <v-fieldset v-if="verCosteo" legend="Gastos de viaje y Shop (MXN)">
          <div class="flex flex-wrap items-center gap-2 mb-2">
            <v-button
              type="button"
              icon="pi pi-calculator"
              label="Proponer gastos"
              size="small"
              @click="proponerGastos"
            />
            <v-select
              v-model="conceptoAgregar"
              :options="cat.conceptos"
              :optionLabel="
                (c: { nombre: string; destino: string | null }) =>
                  c.destino ? `${c.nombre} (${c.destino})` : c.nombre
              "
              optionValue="id"
              placeholder="Agregar concepto"
              size="small"
              class="w-56"
            />
            <small class="text-neutral-500 dark:text-zinc-400"
              >Hotel y alimentos se multiplican por los días del curso. Corrige el precio con el de
              Concur del día.</small
            >
          </div>
          <v-datatable :value="f.renglones" size="small" showGridlines class="p-datatable-sm">
            <template #empty>Sin gastos. Usa «Proponer gastos».</template>
            <v-column field="seccion" header="Sección" />
            <v-column header="Concepto">
              <template #body="{ data }: { data: IRenglon }">
                <v-inputtext v-model="data.nombre" size="small" fluid maxlength="120" />
              </template>
            </v-column>
            <v-column header="Cantidad">
              <template #body="{ data }: { data: IRenglon }">
                <div class="flex items-center gap-1">
                  <v-inputnumber
                    v-model="data.cantidad"
                    :min="0"
                    :max="10000"
                    :maxFractionDigits="2"
                    size="small"
                    inputClass="w-16"
                  />
                  <span class="text-xs! text-neutral-500">{{
                    unidades[data.unidad] ?? data.unidad
                  }}</span>
                </div>
              </template>
            </v-column>
            <v-column header="Precio MXN">
              <template #body="{ data }: { data: IRenglon }">
                <v-inputnumber
                  v-model="data.precioMxn"
                  :min="0"
                  :max="10000000"
                  mode="decimal"
                  :minFractionDigits="2"
                  size="small"
                  inputClass="w-24"
                />
                <small
                  v-if="
                    data.tarifaReferenciaMxn !== undefined &&
                    Number(data.tarifaReferenciaMxn) !== Number(data.precioMxn)
                  "
                  class="block text-neutral-500 dark:text-zinc-400"
                  >Ref. {{ dinero(data.tarifaReferenciaMxn) }}</small
                >
              </template>
            </v-column>
            <v-column header="Origen">
              <template #body="{ data, index }: { data: IRenglon; index: number }">
                <div class="flex flex-col gap-1">
                  <v-select
                    v-model="data.fuente"
                    :options="['Referencia', 'Concur']"
                    size="small"
                  />
                  <v-datepicker
                    v-if="data.fuente === 'Concur'"
                    :modelValue="fechaConcurDe(index, data)"
                    @update:modelValue="
                      (d: Date | Date[] | (Date | null)[] | null | undefined) =>
                        (fechasConcur[index] = (d as Date) ?? null)
                    "
                    dateFormat="dd/mm/yy"
                    size="small"
                    placeholder="Fecha de consulta"
                    :maxDate="new Date()"
                  />
                </div>
              </template>
            </v-column>
            <v-column header="Importe">
              <template #body="{ data }: { data: IRenglon }">
                <span class="tabular-nums">{{
                  dinero((Number(data.cantidad) || 0) * (Number(data.precioMxn) || 0))
                }}</span>
              </template>
            </v-column>
            <v-column header="">
              <template #body="{ index }: { index: number }">
                <v-button
                  type="button"
                  icon="pi pi-trash"
                  severity="danger"
                  size="small"
                  text
                  aria-label="Quitar"
                  @click="quitar(index)"
                />
              </template>
            </v-column>
          </v-datatable>
        </v-fieldset>

        <v-fieldset legend="Textos del formato">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div class="md:col-span-2">
              <label for="cot-objetivo">Objetivo del curso</label>
              <v-textarea
                id="cot-objetivo"
                fluid
                autoResize
                rows="3"
                v-model="f.objetivo"
                maxlength="3000"
              />
            </div>
            <div>
              <label for="cot-dirigido">Dirigido a</label>
              <v-textarea
                id="cot-dirigido"
                fluid
                autoResize
                rows="2"
                v-model="f.dirigidoA"
                maxlength="2000"
              />
            </div>
            <div>
              <label for="cot-requisito">Requisito del alumno</label>
              <v-textarea
                id="cot-requisito"
                fluid
                autoResize
                rows="2"
                v-model="f.requisito"
                maxlength="1000"
              />
            </div>
            <div>
              <label for="cot-ejecucion">Fecha de ejecución (texto)</label>
              <v-inputtext
                id="cot-ejecucion"
                fluid
                v-model="f.ejecucionTexto"
                maxlength="300"
                placeholder="Vacío = las fechas elegidas o «Común acuerdo con el cliente»"
              />
            </div>
            <div>
              <label for="cot-part-texto">Cantidad de participantes (texto)</label>
              <v-inputtext
                id="cot-part-texto"
                fluid
                v-model="f.participantesTexto"
                maxlength="200"
              />
            </div>
            <div class="md:col-span-2">
              <label for="cot-aporte">Aporte del cliente</label>
              <v-textarea
                id="cot-aporte"
                fluid
                autoResize
                rows="4"
                v-model="f.aporteCliente"
                maxlength="2000"
              />
            </div>
          </div>
          <p class="m-0 mt-2 text-xs! text-neutral-500 dark:text-zinc-400">
            La duración se escribe sola con las horas. Evaluación, Incluye y condiciones salen de
            Parámetros.
          </p>
        </v-fieldset>

        <v-fieldset legend="Condiciones">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label for="cot-moneda">Moneda</label>
              <v-select inputId="cot-moneda" fluid v-model="f.moneda" :options="['USD', 'MXN']" />
            </div>
            <div>
              <label for="cot-vigencia">Vigencia (días)</label>
              <v-inputnumber
                inputId="cot-vigencia"
                fluid
                v-model="f.vigenciaDias"
                :min="1"
                :max="180"
                showButtons
              />
            </div>
            <div>
              <label for="cot-seguimiento">Próximo seguimiento</label>
              <v-datepicker
                inputId="cot-seguimiento"
                fluid
                showIcon
                showClear
                dateFormat="dd/mm/yy"
                v-model="fechas.seguimiento"
              />
            </div>
          </div>
        </v-fieldset>

        <div class="flex justify-end gap-3">
          <v-button type="button" label="Cancelar" severity="secondary" @click="visible = false" />
          <v-button type="submit" icon="pi pi-save" label="Guardar" :loading="guardando" />
        </div>
      </form>

      <aside
        class="xl:sticky xl:top-2 self-start bg-white dark:bg-zinc-800 rounded-xl shadow-2xs border border-neutral-200/80 dark:border-zinc-700 p-4 flex flex-col gap-3"
      >
        <h3
          class="m-0! text-xs! font-semibold! uppercase tracking-wider text-neutral-500 dark:text-zinc-400"
        >
          Resumen
        </h3>
        <div>
          <div class="text-xs! text-neutral-500 dark:text-zinc-400">Tipo de cambio MXN/USD</div>
          <div
            class="text-lg! font-semibold tabular-nums"
            :class="
              tcTexto.ok
                ? 'text-[#283d98] dark:text-[#8ea0f0]'
                : 'text-orange-600 dark:text-orange-300'
            "
          >
            {{ tcTexto.valor ? Number(tcTexto.valor).toFixed(4) : 'Sin dato' }}
          </div>
          <div class="text-xs! text-neutral-500 dark:text-zinc-400">{{ tcTexto.nota }}</div>
          <div v-if="!tcTexto.ok" class="text-xs! text-orange-700 dark:text-orange-300 mt-1">
            Se puede guardar el borrador; para enviar debe estar confirmado entre Banxico y el DOF.
          </div>
        </div>
        <template v-if="estimado && verCosteo">
          <div class="flex justify-between text-sm!">
            <span>Instructor</span
            ><span class="tabular-nums">{{ dinero(estimado.instructorUsd, 'USD') }}</span>
          </div>
          <div class="flex justify-between text-sm!">
            <span>Gastos ({{ dinero(estimado.gastosMxn, 'MXN') }})</span
            ><span class="tabular-nums">{{ dinero(estimado.ventaRecuperableUsd, 'USD') }}</span>
          </div>
        </template>
        <template v-if="estimado">
          <div
            class="border-t border-neutral-200 dark:border-zinc-700 pt-2 flex justify-between text-sm!"
          >
            <span>Precio antes de IVA</span
            ><span class="font-semibold tabular-nums">{{
              dinero(estimado.subtotal, f.moneda)
            }}</span>
          </div>
          <div class="flex justify-between text-sm!">
            <span>IVA 16 %</span
            ><span class="tabular-nums">{{ dinero(estimado.iva, f.moneda) }}</span>
          </div>
          <div class="flex justify-between">
            <span class="font-semibold">Total</span
            ><span class="text-xl! font-bold tabular-nums text-[#283d98] dark:text-[#8ea0f0]">{{
              dinero(estimado.total, f.moneda)
            }}</span>
          </div>
          <p class="m-0 text-xs! text-neutral-500 dark:text-zinc-400">
            Estimado. El servidor lo vuelve a calcular al guardar.
          </p>
        </template>
        <p v-else class="m-0 text-sm! text-neutral-500 dark:text-zinc-400">
          {{
            verCosteo
              ? 'Sin tipo de cambio todavía no hay precio.'
              : 'El precio se calcula al guardar.'
          }}
        </p>
        <div
          v-if="empresaElegida"
          class="text-xs! text-neutral-500 dark:text-zinc-400 border-t border-neutral-200 dark:border-zinc-700 pt-2"
        >
          {{ empresaElegida.razonSocial }} · {{ tipo }}<br />Emisión {{ hoy }}
        </div>
      </aside>
    </div>
  </v-dialog>
</template>
