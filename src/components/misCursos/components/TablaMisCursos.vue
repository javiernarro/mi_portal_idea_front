<script setup lang="ts">
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
import type { IClaseEmpleado } from '@/components/clase/interfaces/clase_empleado'
import type { PropsTabla } from '../interface/propsTabla'
import { computed, ref } from 'vue'
import { FilterMatchMode } from '@primevue/core/api'
import { pregunta } from '@/helper/mensajes'
import usePdfsCertificados from '../composables/usePdfsCertificados'
import { verificarPermiso } from '@/guards/verificarPermiso'
import { guardarPdf } from '@/components/agente/helpers/descargar'
import moment from 'moment'
import EstadoVacio from '@/components/comunes/EstadoVacio.vue'

// "2026-11-09" -> "9 nov 2026"
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const fechaLegible = (f?: string | Date | null) => {
  if (!f) return ''
  const [y, m, d] = String(f).slice(0, 10).split('-')
  return `${Number(d)} ${MESES[Number(m) - 1]} ${y}`
}

const { misCursos } = defineProps<PropsTabla>()

// Comentarios aceptados SOLO en esta consulta: no se guardan en la base de datos.
// Cada vez que se vuelve a consultar, hay que aceptarlos de nuevo.
const aceptados = ref(new Set<number>())
const tieneComentarios = (x: IClaseEmpleado) => x.comentarios !== null
const comentariosPendientes = (x: IClaseEmpleado) =>
  tieneComentarios(x) && !aceptados.value.has(x.id!)
// Agentes externos (Javier, 15-dic-2026): la DC-3 es la hoja que entregó el agente (si ya se cargó)
const deAgente = (x: IClaseEmpleado) => !!x.clase?.agenteId
const documento = (x: IClaseEmpleado, tipo: 'DC3' | 'DIPLOMA') =>
  x.documentos?.some((d) => d.tipo === tipo)
const puedeDescargar = (x: IClaseEmpleado) =>
  deAgente(x)
    ? !!x.aprobado && !!x.clase?.calificada && !!documento(x, 'DC3')
    : !!x.aprobado && !!x.clase?.calificada && !comentariosPendientes(x)
const agente = (x: IClaseEmpleado) => x.clase?.agente?.razonSocial ?? 'KOMATSU MAQUINARIAS MEXICO'
const nombreArchivo = (x: IClaseEmpleado, tipo: string) => `${tipo} ${x.clase?.curso?.nombre ?? ''}`
const bajarDeAgente = (x: IClaseEmpleado, tipo: 'DC3' | 'DIPLOMA') =>
  guardarPdf(
    `/${tipo === 'DC3' ? 'constancia' : 'diploma'}-agente/${x.id}`,
    nombreArchivo(x, tipo === 'DC3' ? 'DC-3' : 'Diploma'),
  )

// Licencia (Javier, 15-dic-2026): vence = fin de la capacitación + meses del curso, solo si acreditó
const vencimiento = (x: IClaseEmpleado) => {
  const meses = x.clase?.curso?.licenciaMeses
  if (!meses || !x.aprobado || !x.clase?.calificada || !x.clase?.fechaFinalizacion) return null
  return moment(String(x.clase.fechaFinalizacion).slice(0, 10)).add(meses, 'months')
}
const diasLicencia = (x: IClaseEmpleado) =>
  vencimiento(x)?.diff(moment().startOf('day'), 'days') ?? null
const aceptarComentarios = (x: IClaseEmpleado) => {
  pregunta('Comentarios del instructor', `${x.comentarios}`).then(() => {
    aceptados.value = new Set(aceptados.value).add(x.id!)
  })
}
const { descargarCertificados, descargando } = usePdfsCertificados()

const resumen = computed(() => {
  const lista = misCursos ?? []
  const vencidas = lista.filter((x) => (diasLicencia(x) ?? 0) < 0).length
  const filas = [
    { etiqueta: 'cursos', valor: lista.length, clase: 'text-[#283d98] dark:text-[#8ea0f0]' },
    {
      etiqueta: 'acreditados',
      valor: lista.filter((x) => x.clase?.calificada && x.aprobado).length,
      clase: 'text-[#283d98] dark:text-[#8ea0f0]',
    },
    {
      etiqueta: 'en curso',
      valor: lista.filter((x) => x.clase?.estatus?.toLowerCase() === 'en curso').length,
      clase: 'text-[#283d98] dark:text-[#8ea0f0]',
    },
  ]
  if (lista.some((x) => x.clase?.curso?.licenciaMeses))
    filas.push({
      etiqueta: 'licencias vencidas',
      valor: vencidas,
      clase: vencidas ? 'text-red-600 dark:text-red-400' : 'text-[#283d98] dark:text-[#8ea0f0]',
    })
  return filas
})

const certificadosSeleccionados = ref<IClaseEmpleado[]>([])

const descargar = () => {
  const elegidos = certificadosSeleccionados.value.filter((x) => puedeDescargar(x))
  descargarCertificados(
    elegidos.filter((x) => !deAgente(x)).map((x) => x.id!),
    elegidos
      .filter((x) => deAgente(x))
      .map((x) => ({ id: x.id!, nombre: nombreArchivo(x, 'DC-3') })),
  )
}

const selectableItems = computed(() => {
  return misCursos?.filter((item) => puedeDescargar(item)) || []
})

const allSelected = computed(() => {
  if (selectableItems.value.length === 0) return false
  return selectableItems.value.every((item) =>
    certificadosSeleccionados.value.some((selected) => selected.claseId === item.claseId),
  )
})

const estatusClase = (estatus: string) => {
  const estatusSplit = estatus.split('')
  estatusSplit[0] = estatusSplit[0]!.toUpperCase()
  return estatusSplit.join('')
}

const isSelected = (data: IClaseEmpleado) => {
  return certificadosSeleccionados.value.some((item) => item.claseId === data.claseId)
}

const toggleSelection = (data: IClaseEmpleado) => {
  const index = certificadosSeleccionados.value.findIndex((item) => item.claseId === data.claseId)
  if (index > -1) {
    certificadosSeleccionados.value.splice(index, 1)
  } else {
    certificadosSeleccionados.value.push(data)
  }
}

const toggleSelectAll = () => {
  if (allSelected.value) {
    certificadosSeleccionados.value = []
  } else {
    certificadosSeleccionados.value = [...selectableItems.value]
  }
}

const filters = ref({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS },
  'clase.curso.nombre': { value: null, matchMode: FilterMatchMode.STARTS_WITH },
})
</script>

<template>
  <!-- Resumen (Refero, Javier 23-dic-2026): contado de la misma tabla -->
  <div v-if="misCursos?.length" class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
    <div
      v-for="t in resumen"
      :key="t.etiqueta"
      class="rounded-xl border border-neutral-200 dark:border-zinc-700 px-4 py-2.5"
    >
      <div class="text-2xl! font-bold tracking-tight tabular-nums" :class="t.clase">
        {{ t.valor }}
      </div>
      <div class="text-xs! text-neutral-500 dark:text-zinc-400">{{ t.etiqueta }}</div>
    </div>
  </div>
  <v-datatable
    :value="misCursos"
    showGridlines
    size="small"
    class="p-datatable-sm"
    responsiveLayout="scroll"
    v-model:filters="filters"
    :globalFilterFields="['clase.curso.nombre']"
    paginator
    :rows="FILAS_POR_PAGINA"
    :rowsPerPageOptions="OPCIONES_FILAS"
    :loading="cargando"
  >
    <template #header>
      <div class="flex justify-between items-center">
        <v-iconfield>
          <v-inputicon>
            <i class="pi pi-search" />
          </v-inputicon>
          <v-inputtext v-model="filters['global'].value" placeholder="Buscar..." />
        </v-iconfield>
      </div>
    </template>

    <template #empty>
      <EsqueletoTabla v-if="cargando" />
      <EstadoVacio
        v-else
        icono="pi-book"
        titulo="Aún no tienes cursos registrados"
        texto="Cuando te inscriban a una capacitación aparecerá aquí con su calificación y su DC‑3."
      />
    </template>

    <!-- <v-column header="Clase" sortable>
      <template #body="{ data }: { data: IClaseEmpleado }">
        {{ data.clase!.id }}
      </template>
    </v-column> -->
    <v-column header="Curso" sortable>
      <template #body="{ data }: { data: IClaseEmpleado }">
        {{ data.clase!.curso.nombre }}
      </template>
    </v-column>
    <v-column header="Fecha" sortable>
      <template #body="{ data }: { data: IClaseEmpleado }">
        <span class="whitespace-nowrap">{{ fechaLegible(data.clase!.fechaInicio) }}</span>
      </template>
    </v-column>
    <v-column
      header="Agente capacitador"
      sortable
      :field="(d: IClaseEmpleado) => agente(d)"
      :sortField="(d: IClaseEmpleado) => agente(d)"
    />
    <v-column header="Progreso" sortable>
      <template #body="{ data }: { data: IClaseEmpleado }">
        <v-tag :value="estatusClase(data.clase!.estatus)" severity="info" class="w-full" />
      </template>
    </v-column>

    <v-column header="Calificación" sortable>
      <template #body="{ data }: { data: IClaseEmpleado }">
        <span
          v-if="data.calificacion === null || data.calificacion === undefined"
          class="text-neutral-400 dark:text-zinc-500"
          >—</span
        >
        <!-- Barrita con marca en 80 (aprobatoria): verde si acredita y roja si no -->
        <div v-else class="flex items-center gap-2" v-tooltip.top="'Aprobatoria: 80'">
          <b class="w-7 tabular-nums">{{ data.calificacion }}</b>
          <div class="relative w-16 h-1.5 rounded-full bg-neutral-200 dark:bg-zinc-700">
            <div
              class="h-full rounded-full"
              :class="
                !data.clase?.calificada
                  ? 'bg-neutral-400 dark:bg-zinc-500'
                  : data.aprobado
                    ? 'bg-green-600 dark:bg-green-400'
                    : 'bg-red-600 dark:bg-red-400'
              "
              :style="{ width: `${Math.min(100, Math.max(0, Number(data.calificacion)))}%` }"
            ></div>
            <div
              class="absolute left-[80%] -top-1 w-px h-3.5 bg-neutral-500 dark:bg-zinc-400"
              aria-hidden="true"
            ></div>
          </div>
        </div>
      </template>
    </v-column>
    <v-column header="Estado" sortable>
      <template #body="{ data }: { data: IClaseEmpleado }">
        <v-tag
          :value="data.aprobado ? 'Acreditado' : 'No acreditado'"
          :severity="data.aprobado ? 'success' : 'danger'"
          class="w-full!"
          v-if="data.clase!.calificada"
        />
        <v-tag value="Sin calificar" severity="warn" class="w-full" v-else />
      </template>
    </v-column>

    <v-column header="Licencia" v-if="misCursos?.some((x) => x.clase?.curso?.licenciaMeses)">
      <template #body="{ data }: { data: IClaseEmpleado }">
        <v-tag
          v-if="vencimiento(data)"
          class="w-full"
          :severity="
            diasLicencia(data)! < 0 ? 'danger' : diasLicencia(data)! <= 90 ? 'warn' : 'success'
          "
          :value="`${diasLicencia(data)! < 0 ? 'Vencida' : 'Vence'} ${vencimiento(data)!.format('DD/MM/YYYY')}`"
        />
      </template>
    </v-column>

    <v-column header="Comentarios" :style="{ width: '300px' }">
      <template #body="{ data }: { data: IClaseEmpleado }">
        <span v-if="data.comentarios" class="text-sm">{{ data.comentarios }}</span>
        <span v-else class="text-neutral-400 dark:text-zinc-500">—</span>
      </template>
    </v-column>

    <v-column header="Descargar DC3" v-if="verificarPermiso('Empleados.Descargar.DC3')">
      <template #body="{ data }: { data: IClaseEmpleado }">
        <div class="flex justify-center">
          <template v-if="deAgente(data)">
            <v-button
              icon="pi pi-file-pdf"
              severity="danger"
              size="small"
              v-if="puedeDescargar(data)"
              @click="bajarDeAgente(data, 'DC3')"
            />
            <v-button
              icon="pi pi-trophy"
              size="small"
              text
              v-if="documento(data, 'DIPLOMA')"
              v-tooltip.top="'Diploma'"
              @click="bajarDeAgente(data, 'DIPLOMA')"
            />
          </template>
          <router-link
            :to="{
              name: !empleado ? 'certificado-pdf' : 'certificado-empleado-pdf',
              params: { id: data.id },
            }"
            v-else-if="puedeDescargar(data)"
          >
            <v-button icon="pi pi-file-pdf" severity="danger" size="small" />
          </router-link>
          <v-button
            icon="pi pi-check"
            size="small"
            @click="aceptarComentarios(data)"
            v-if="!deAgente(data) && comentariosPendientes(data) && data.clase?.calificada"
          />
        </div>
      </template>
    </v-column>

    <v-column headerStyle="width: 3rem" v-if="verificarPermiso('Empleados.Descargar.DC3')">
      <template #header>
        <v-checkbox
          v-if="selectableItems.length > 0"
          :modelValue="allSelected"
          @update:modelValue="toggleSelectAll"
          binary
        />
      </template>
      <template #body="{ data }: { data: IClaseEmpleado }">
        <v-checkbox
          v-if="puedeDescargar(data) && verificarPermiso('Empleados.Descargar.DC3')"
          :modelValue="isSelected(data)"
          @update:modelValue="toggleSelection(data)"
          binary
        />
      </template>
    </v-column>
  </v-datatable>
  <div class="flex justify-end mt-2" v-if="verificarPermiso('Empleados.Descargar.DC3')">
    <v-button
      icon="pi pi-download"
      label="Descargar todo"
      size="small"
      type="button"
      @click="descargar"
      :loading="descargando"
      :disabled="certificadosSeleccionados.length === 0 || descargando"
    />
  </div>
</template>

<style scoped></style>
