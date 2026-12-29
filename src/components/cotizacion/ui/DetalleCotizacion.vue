<script setup lang="ts">
// Detalle de una cotización: datos, acciones por estado, PDFs, seguimiento, bitácora y revisiones.
// Los avisos del punto rojo abren esta ruta (/detalle-cotizacion/:id).
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import router from '@/router'
import { verificarPermiso } from '@/guards/verificarPermiso'
import { mensajeError, mensajeOk, mensajeWarning, pregunta } from '@/helper/mensajes'
import FormularioCotizacion from '../components/FormularioCotizacion.vue'
import VisorPdf from '../components/VisorPdf.vue'
import {
  docCartaDescriptiva,
  docCosteoInterno,
  docCotizacionCliente,
  nombreArchivo,
} from '../helpers/pdfCotizacion'
import {
  dinero,
  EDITABLES,
  getBitacora,
  getCartaDeCotizacion,
  getCotizacion,
  getOrdenesDisponibles,
  getPdfCliente,
  getPdfInterno,
  getRevisiones,
  mensajeDe,
  postSeguimiento,
  putEstado,
  severidad,
  TRANSICIONES,
  type Estado,
} from '../services/cotizacion'

const UNIDADES: Record<string, string> = { viaje: 'viaje', noche: 'noche', dia: 'día', servicio: 'servicio', participante: 'participante', pieza: 'pieza' }
const visible = ref(true)
const route = useRoute()
const id = Number(route.params.id)
const queryClient = useQueryClient()
const puedeModificar = verificarPermiso('Cotizaciones.Modificar')
const verCosteo = verificarPermiso('Cotizaciones.Costeo')

const {
  data: c,
  isLoading,
  isError,
} = useQuery({
  queryKey: ['cotizaciones', 'detalle', id],
  queryFn: () => getCotizacion(id),
  retry: false,
})
const seccion = ref<'datos' | 'bitacora' | 'revisiones'>('datos')
const { data: bitacora } = useQuery({
  queryKey: ['cotizaciones', 'bitacora', id],
  queryFn: () => getBitacora(id),
  enabled: computed(() => seccion.value === 'bitacora'),
})
const { data: revisiones } = useQuery({
  queryKey: ['cotizaciones', 'revisiones', id],
  queryFn: () => getRevisiones(id),
  enabled: computed(() => seccion.value === 'revisiones'),
})

const refrescar = () => queryClient.invalidateQueries({ queryKey: ['cotizaciones'] })
const editar = ref(false)
const editable = computed(() => !!c.value && puedeModificar && EDITABLES.includes(c.value.estado))
const siguientes = computed<readonly Estado[]>(() =>
  c.value && puedeModificar ? TRANSICIONES[c.value.estado] : [],
)

const fecha = (iso: string | null | undefined) =>
  iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—'
const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })

// Cambio de estado: Enviar pasa por una revisión rápida; Rechazar pide motivo; Con orden pide la orden.
const dialogo = ref<Estado | null>(null)
const motivo = ref('')
const ordenId = ref<number | null>(null)
const trabajando = ref(false)
const { data: ordenes } = useQuery({
  queryKey: ['cotizaciones', 'ordenes', id],
  queryFn: () => getOrdenesDisponibles(id),
  enabled: computed(() => dialogo.value === 'Con orden'),
})
const textoBoton: Record<string, { label: string; icon: string; severity?: string }> = {
  Enviada: { label: 'Marcar como enviada', icon: 'pi pi-send' },
  'En negociación': { label: 'Pasar a negociación', icon: 'pi pi-comments', severity: 'warn' },
  Aceptada: { label: 'Aceptar', icon: 'pi pi-check', severity: 'success' },
  'Con orden': { label: 'Ligar orden de trabajo', icon: 'pi pi-link', severity: 'success' },
  Rechazada: { label: 'Rechazar', icon: 'pi pi-times', severity: 'danger' },
}
const abrirEstado = (e: Estado) => {
  motivo.value = ''
  ordenId.value = null
  dialogo.value = e
}
const confirmarEstado = async () => {
  const e = dialogo.value
  if (!e) return
  if (e === 'Rechazada' && motivo.value.trim().length < 3)
    return mensajeWarning('Escribe el motivo del rechazo.')
  if (e === 'Con orden' && !ordenId.value) return mensajeWarning('Elige la orden de trabajo.')
  trabajando.value = true
  try {
    const r = await putEstado(id, {
      estado: e,
      motivo: e === 'Rechazada' ? motivo.value.trim() : null,
      nota: e !== 'Rechazada' && motivo.value.trim() ? motivo.value.trim() : null,
      ordenId: e === 'Con orden' ? ordenId.value : null,
    })
    mensajeOk(r.mensaje)
    if (r.alerta) mensajeWarning(r.alerta)
    dialogo.value = null
    refrescar()
  } catch (err) {
    mensajeError(mensajeDe(err))
  } finally {
    trabajando.value = false
  }
}

// Seguimiento
const nota = ref('')
const proximo = ref<Date | null>(null)
const guardarSeguimiento = async () => {
  if (nota.value.trim().length < 3) return mensajeWarning('Escribe qué se habló con el cliente.')
  try {
    mensajeOk(
      await postSeguimiento(id, {
        nota: nota.value.trim(),
        proximoSeguimiento: proximo.value ? proximo.value.toLocaleDateString('en-CA') : null,
      }),
    )
    nota.value = ''
    proximo.value = null
    refrescar()
  } catch (err) {
    mensajeError(mensajeDe(err))
  }
}

// PDFs
const pdf = ref<'cliente' | 'interno' | 'carta' | null>(null)
const pdfVisible = computed({ get: () => !!pdf.value, set: (v) => !v && (pdf.value = null) })
const pdfTitulo = computed(
  () =>
    ({ cliente: 'Cotización', interno: 'Costeo interno', carta: 'Carta descriptiva' })[
      pdf.value ?? 'cliente'
    ],
)
const pdfArchivo = computed(() =>
  nombreArchivo(
    `${pdf.value === 'carta' ? 'Carta descriptiva' : pdf.value === 'interno' ? 'Costeo' : 'Cotizacion'} ${c.value?.folio ?? ''}`,
  ),
)
const documento = async () => {
  if (pdf.value === 'interno') return docCosteoInterno(await getPdfInterno(id))
  if (pdf.value === 'carta') return docCartaDescriptiva(await getCartaDeCotizacion(id))
  return docCotizacionCliente(await getPdfCliente(id))
}
const abrirPdf = async (t: 'cliente' | 'interno' | 'carta') => {
  if (t === 'cliente' && c.value?.estado === 'Borrador')
    await pregunta(
      'Borrador',
      'El PDF de un borrador sale con la marca BORRADOR. Para enviarlo al cliente, primero márcala como enviada.',
      'Ver de todos modos',
    )
  pdf.value = t
}
const campos = computed(() =>
  c.value
    ? [
        ['Empresa', c.value.empresa],
        [
          'Contacto',
          [c.value.contactoNombre, c.value.contactoCorreo, c.value.contactoTelefono]
            .filter(Boolean)
            .join(' · ') || '—',
        ],
        ['Curso', `${c.value.curso}${c.value.modelos ? ` (${c.value.modelos})` : ''}`],
        ['Horas', `${c.value.horas} h · ${c.value.duracionTexto ?? ''}`],
        [
          'Fechas',
          c.value.fechaInicio
            ? `${fecha(c.value.fechaInicio)} al ${fecha(c.value.fechaFin)}`
            : 'Por definir',
        ],
        ['Destino', [c.value.destino, c.value.lugar].filter(Boolean).join(' · ') || '—'],
        [
          'Instructores',
          [
            c.value.instructorPrimario && `${c.value.instructorPrimario} (primario)`,
            c.value.instructorSecundario && `${c.value.instructorSecundario} (secundario)`,
          ]
            .filter(Boolean)
            .join(' · ') || 'Sin asignar',
        ],
        ['Participantes', `${c.value.participantes} · viajan ${c.value.personasViajan}`],
        [
          'Tipo de cambio',
          c.value.tcValor
            ? `${Number(c.value.tcValor).toFixed(4)} · FIX ${fecha(c.value.tcFecha)} · ${c.value.tcFuente ?? ''}`
            : 'Sin dato',
        ],
        ['Emisión / envío', `${fecha(c.value.fechaEmision)} / ${fecha(c.value.fechaEnvio)}`],
        [
          'Vigencia',
          `${c.value.vigenciaDias} días${c.value.fechaVencimiento ? ` · vence ${fecha(c.value.fechaVencimiento)}` : ''}`,
        ],
        [
          'Próximo seguimiento',
          `${fecha(c.value.proximoSeguimiento)} · ${c.value.seguimientos} registrados`,
        ],
        ['Orden de trabajo', c.value.ordenReferencia ?? '—'],
        ['Elaboró', c.value.creadoPor ?? '—'],
      ]
    : [],
)
</script>

<template>
  <v-dialog
    v-model:visible="visible"
    modal
    :style="{ width: '80%', maxWidth: '1200px' }"
    @after-hide="router.push({ name: 'lista-cotizaciones' })"
  >
    <template #header>
      <div class="flex flex-wrap items-center gap-3">
        <span class="text-lg! font-semibold">{{ c?.folio ?? 'Cotización' }}</span>
        <span v-if="c?.revision" class="text-xs! text-neutral-500 dark:text-zinc-400"
          >revisión {{ c.revision }}</span
        >
        <v-tag v-if="c" :value="c.estado" :severity="severidad(c.estado)" />
      </div>
    </template>

    <v-skeleton v-if="isLoading" width="100%" height="50vh" />
    <p v-else-if="isError || !c" class="m-0">No se encontró la cotización.</p>
    <div v-else class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center gap-2">
        <v-button
          icon="pi pi-file-pdf"
          label="Cotización"
          size="small"
          severity="danger"
          @click="abrirPdf('cliente')"
        />
        <v-button
          v-if="verCosteo"
          icon="pi pi-calculator"
          label="Costeo interno"
          size="small"
          severity="secondary"
          @click="abrirPdf('interno')"
        />
        <v-button
          v-if="c.cartaId"
          icon="pi pi-book"
          label="Carta descriptiva"
          size="small"
          severity="secondary"
          @click="abrirPdf('carta')"
        />
        <span class="flex-1"></span>
        <v-button
          v-if="editable"
          icon="pi pi-pencil"
          label="Editar"
          size="small"
          severity="secondary"
          @click="editar = true"
        />
        <v-button
          v-for="e in siguientes"
          :key="e"
          :icon="textoBoton[e]?.icon"
          :label="
            c.estado === 'Vencida' && e === 'Enviada'
              ? 'Reenviar'
              : c.estado === 'En negociación' && e === 'Enviada'
                ? 'Reenviar'
                : textoBoton[e]?.label
          "
          :severity="textoBoton[e]?.severity"
          size="small"
          @click="abrirEstado(e)"
        />
      </div>

      <p v-if="c.motivoRechazo" class="m-0 text-sm! text-red-700 dark:text-red-300">
        Motivo del rechazo: {{ c.motivoRechazo }}
      </p>
      <ul
        v-if="c.agenda && (c.agenda.bloqueos.length || c.agenda.avisos.length)"
        class="m-0 pl-5 text-sm! text-orange-700 dark:text-orange-300"
      >
        <li v-for="a in [...c.agenda.bloqueos, ...c.agenda.avisos]" :key="a">{{ a }}</li>
      </ul>

      <div class="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
        <div class="min-w-0">
          <nav
            class="inline-flex flex-wrap items-center gap-1 bg-neutral-50 dark:bg-zinc-800 p-1 rounded-lg border border-neutral-200/70 dark:border-zinc-700 mb-3"
            role="tablist"
            aria-label="Secciones"
          >
            <button
              v-for="o in [
                { id: 'datos', texto: 'Datos' },
                { id: 'bitacora', texto: 'Bitácora' },
                { id: 'revisiones', texto: 'Revisiones' },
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

          <dl
            v-if="seccion === 'datos'"
            class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 m-0"
          >
            <div v-for="[k, v] in campos" :key="k" class="min-w-0">
              <dt class="text-xs! uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
                {{ k }}
              </dt>
              <dd class="m-0 break-words">{{ v }}</dd>
            </div>
            <div v-if="verCosteo && c.renglones?.length" class="md:col-span-2 mt-2">
              <dt
                class="text-xs! uppercase tracking-wider text-neutral-500 dark:text-zinc-400 mb-1"
              >
                Gastos
              </dt>
              <v-datatable :value="c.renglones" size="small" showGridlines>
                <v-column field="seccion" header="Sección" />
                <v-column field="nombre" header="Concepto" />
                <v-column header="Cantidad"
                  ><template #body="{ data }"
                    >{{ Number(data.cantidad) }} {{ UNIDADES[data.unidad] ?? data.unidad }}</template
                  ></v-column
                >
                <v-column header="Precio MXN"
                  ><template #body="{ data }">{{ dinero(data.precioMxn) }}</template></v-column
                >
                <v-column header="Origen"
                  ><template #body="{ data }"
                    >{{ data.fuente
                    }}{{ data.fechaConcur ? ` ${fecha(data.fechaConcur)}` : '' }}</template
                  ></v-column
                >
              </v-datatable>
            </div>
          </dl>

          <v-datatable
            v-else-if="seccion === 'bitacora'"
            :value="bitacora ?? []"
            size="small"
            showGridlines
            paginator
            :rows="10"
          >
            <template #empty>Sin movimientos.</template>
            <v-column header="Fecha"
              ><template #body="{ data }">{{ fechaHora(data.fecha) }}</template></v-column
            >
            <v-column field="accion" header="Acción" />
            <v-column field="detalle" header="Detalle" />
            <v-column field="nombre" header="Usuario" />
          </v-datatable>

          <v-datatable v-else :value="revisiones ?? []" size="small" showGridlines>
            <template #empty
              >Sin revisiones. Se guarda una cada vez que se cambia una cotización ya
              enviada.</template
            >
            <v-column field="revision" header="Revisión" />
            <v-column header="Fecha"
              ><template #body="{ data }">{{ fechaHora(data.fecha) }}</template></v-column
            >
            <v-column field="horas" header="Horas" />
            <v-column header="Importe"
              ><template #body="{ data }">{{
                dinero(data.subtotalMoneda, data.moneda)
              }}</template></v-column
            >
            <v-column field="nombre" header="Usuario" />
          </v-datatable>
        </div>

        <aside
          class="self-start bg-white dark:bg-zinc-800 rounded-xl shadow-2xs border border-neutral-200/80 dark:border-zinc-700 p-4 flex flex-col gap-2"
        >
          <h3
            class="m-0! text-xs! font-semibold! uppercase tracking-wider text-neutral-500 dark:text-zinc-400"
          >
            Precio
          </h3>
          <div class="flex justify-between text-sm!">
            <span>Antes de IVA</span
            ><span class="font-semibold tabular-nums">{{
              dinero(c.subtotalMoneda, c.moneda)
            }}</span>
          </div>
          <div class="flex justify-between">
            <span class="font-semibold">Total con IVA</span
            ><span class="text-xl! font-bold tabular-nums text-[#283d98] dark:text-[#8ea0f0]">{{
              dinero(c.totalMoneda, c.moneda)
            }}</span>
          </div>
          <template v-if="verCosteo && c.instructorUsd !== undefined">
            <div
              class="border-t border-neutral-200 dark:border-zinc-700 pt-2 flex justify-between text-xs!"
            >
              <span>Instructor</span
              ><span class="tabular-nums">{{ dinero(c.instructorUsd, 'USD') }}</span>
            </div>
            <div class="flex justify-between text-xs!">
              <span>Gastos recuperables</span
              ><span class="tabular-nums">{{ dinero(c.recuperableUsd, 'USD') }}</span>
            </div>
            <div class="flex justify-between text-xs!">
              <span>Contingencia {{ Number(c.contingenciaPct) }} %</span
              ><span class="tabular-nums">{{ dinero(c.contingenciaUsd, 'USD') }}</span>
            </div>
            <div class="flex justify-between text-xs!">
              <span>Gastos con margen {{ Number(c.margenPct) }} %</span
              ><span class="tabular-nums">{{ dinero(c.ventaRecuperableUsd, 'USD') }}</span>
            </div>
          </template>

          <template
            v-if="puedeModificar && ['Enviada', 'En negociación', 'Aceptada'].includes(c.estado)"
          >
            <h3
              class="m-0! mt-3 text-xs! font-semibold! uppercase tracking-wider text-neutral-500 dark:text-zinc-400"
            >
              Seguimiento
            </h3>
            <v-textarea
              v-model="nota"
              autoResize
              rows="2"
              maxlength="800"
              placeholder="Qué se habló con el cliente"
              fluid
            />
            <v-datepicker
              v-model="proximo"
              dateFormat="dd/mm/yy"
              showIcon
              placeholder="Próximo seguimiento"
              :minDate="new Date()"
              fluid
            />
            <v-button
              icon="pi pi-save"
              label="Registrar"
              size="small"
              @click="guardarSeguimiento"
            />
          </template>
        </aside>
      </div>
    </div>
  </v-dialog>

  <v-dialog
    :visible="!!dialogo"
    @update:visible="(v: boolean) => !v && (dialogo = null)"
    modal
    :header="
      dialogo === 'Rechazada'
        ? 'Rechazar cotización'
        : dialogo === 'Con orden'
          ? 'Ligar orden de trabajo'
          : `Cambiar a «${dialogo}»`
    "
    :style="{ width: '32rem' }"
  >
    <div class="flex flex-col gap-3">
      <template v-if="dialogo === 'Enviada' && c">
        <p class="m-0">Revisa antes de marcarla como enviada:</p>
        <ul class="m-0 pl-5 text-sm!">
          <li>{{ c.empresa }} · {{ c.curso }}</li>
          <li>
            {{
              c.fechaInicio
                ? `${fecha(c.fechaInicio)} al ${fecha(c.fechaFin)}`
                : 'Sin fechas (son obligatorias)'
            }}
          </li>
          <li>Instructor primario: {{ c.instructorPrimario ?? 'sin asignar (es obligatorio)' }}</li>
          <li>Se toma el tipo de cambio confirmado de hoy y se recalcula el precio.</li>
          <li>
            Vence en {{ c.vigenciaDias }} días. Los instructores reciben aviso de agenda tentativa.
          </li>
        </ul>
      </template>
      <p v-if="dialogo === 'Aceptada'" class="m-0 text-sm!">
        La agenda del instructor primario queda en firme. Si ya tiene otro compromiso en esas
        fechas, no se podrá aceptar.
      </p>
      <template v-if="dialogo === 'Con orden'">
        <label for="cot-orden">Orden de trabajo de {{ c?.empresa }}</label>
        <v-select
          inputId="cot-orden"
          v-model="ordenId"
          filter
          :options="ordenes ?? []"
          :optionLabel="
            (o: { referencia: string | null; referenciaSap: string | null; id: number }) =>
              o.referencia || o.referenciaSap || `Orden ${o.id}`
          "
          optionValue="id"
          placeholder="Elige la orden"
          fluid
          emptyMessage="No hay órdenes libres de esta empresa."
        />
      </template>
      <label v-if="dialogo === 'Rechazada'" for="cot-motivo">Motivo del rechazo</label>
      <v-textarea
        :id="dialogo === 'Rechazada' ? 'cot-motivo' : undefined"
        v-model="motivo"
        autoResize
        rows="2"
        maxlength="500"
        :placeholder="dialogo === 'Rechazada' ? '' : 'Nota (opcional)'"
        fluid
      />
      <div class="flex justify-end gap-3">
        <v-button label="Cancelar" severity="secondary" @click="dialogo = null" />
        <v-button
          :label="dialogo === 'Rechazada' ? 'Rechazar' : 'Confirmar'"
          :severity="dialogo === 'Rechazada' ? 'danger' : undefined"
          :loading="trabajando"
          @click="confirmarEstado"
        />
      </div>
    </div>
  </v-dialog>

  <FormularioCotizacion v-if="c" v-model:visible="editar" :cotizacion="c" />
  <VisorPdf
    v-model:visible="pdfVisible"
    :titulo="`${pdfTitulo} ${c?.folio ?? ''}`"
    :archivo="pdfArchivo"
    :documento="documento"
  />
</template>
