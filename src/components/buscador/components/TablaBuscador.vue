<script setup lang="ts">
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
// Buscador de capacitaciones (Javier, 9-dic-2026): búsqueda sencilla arriba y búsqueda avanzada en ventana.
// Mismo diseño que las tablas de Empleados y Consulta Re-Cat.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { verificarPermiso } from '@/guards/verificarPermiso'
import { useBuscador } from '../composables/useBuscador'
import type { IFilaCapacitacion, IFilaPersona } from '../interfaces/buscador'
import { AVISO_MISMA_PAGINA } from '@/components/notificaciones/servicios'

const router = useRouter()
const route = useRoute()
const cursoValido = (v: unknown) => (/^\d{1,9}$/.test(String(v ?? '')) ? Number(v) : null)
const cursoDelAviso = cursoValido(route.query.cursoId)
const puedeExportar = verificarPermiso('BuscadorCapacitaciones.Exportar')
const puedeVerCalendario = verificarPermiso('Clases.Ver')

const {
  filtros,
  buscar,
  limpiar,
  limpiarAvanzados,
  avanzadosActivos,
  opciones,
  resultado,
  cargando,
  exportar,
  exportando,
  // Aviso de licencias por vencer (Javier, 15-dic-2026): llega con ?cursoId= para ver a quién reprogramar
} = useBuscador(cursoDelAviso ? { cursoId: cursoDelAviso, vista: 'persona' } : {})

// Si el aviso se abre estando ya en el Buscador, la página no se vuelve a montar: se aplica aquí el curso
// del aviso con los demás filtros limpios, igual que al entrar desde otra pantalla
const aplicarAviso = (valor: unknown) => {
  const cursoId = cursoValido(valor)
  if (!cursoId) return
  limpiar()
  filtros.vista = 'persona'
  filtros.cursoId = cursoId
  buscar()
}
watch(() => route.query.cursoId, aplicarAviso)
// El mismo aviso abierto otra vez (la dirección no cambia)
const alAvisoRepetido = () => aplicarAviso(route.query.cursoId)
onMounted(() => window.addEventListener(AVISO_MISMA_PAGINA, alAvisoRepetido))
onBeforeUnmount(() => window.removeEventListener(AVISO_MISMA_PAGINA, alAvisoRepetido))

const avanzada = ref(false)
const buscarAvanzada = () => {
  buscar()
  avanzada.value = false
}

const opcionesVista = [
  { item: 'Por capacitación', value: 'capacitacion' },
  { item: 'Por persona', value: 'persona' },
]
const opcionesTipo = [
  { item: 'Interno', value: 'interno' },
  { item: 'Externo', value: 'externo' },
]
const opcionesModalidad = [
  { item: 'Presencial', value: 'presencial' },
  { item: 'Webinar', value: 'webinar' },
]
const opcionesDivision = [
  { item: 'Servicios', value: 'servicios' },
  { item: 'EMS', value: 'ems' },
  { item: 'Almacén', value: 'almacen' },
  { item: 'Sin definir', value: 'sin' },
]
const opcionesResultado = [
  { item: 'Acreditado', value: 'acreditado' },
  { item: 'No acreditado', value: 'no_acreditado' },
  { item: 'Sin calificar', value: 'sin_calificar' },
]
const opcionesSiNo = [
  { item: 'Sí', value: 'si' },
  { item: 'No', value: 'no' },
]
const opcionesTipoEmpleado = [
  { item: 'Interno', value: 'interno' },
  { item: 'Externo', value: 'externo' },
]
const anios = computed(() => (opciones.value?.anios ?? []).map((a) => ({ item: String(a), value: a })))

const porPersona = computed(() => resultado.value?.vista === 'persona')
const filasCapacitacion = computed(() =>
  porPersona.value ? [] : ((resultado.value?.datos ?? []) as IFilaCapacitacion[]),
)
const filasPersona = computed(() =>
  porPersona.value ? ((resultado.value?.datos ?? []) as IFilaPersona[]) : [],
)
const recortado = computed(() => !!resultado.value && resultado.value.total > resultado.value.datos.length)

// Javier (22-dic-2026): "pendiente" se muestra como "Programado"
const estatusTexto = (estatus: string) =>
  estatus === 'pendiente' ? 'Programado' : estatus ? estatus[0]!.toUpperCase() + estatus.slice(1) : ''
// Javier (27-dic-2026): mismos colores que el semáforo de Capacitaciones
const severidadEstatus = (estatus: string) =>
  estatus === 'pendiente' ? 'info' : estatus === 'en curso' ? 'warn' : estatus === 'finalizada' ? 'success' : 'secondary'
const severidadEstado = (estado: string) =>
  estado === 'Acreditado' ? 'success' : estado === 'No acreditado' ? 'danger' : 'secondary'

const verEnCalendario = (fila: { fechaInicio: string }) =>
  router.push({ path: '/clases', query: { fecha: fila.fechaInicio } })
</script>

<template>
  <div class="mb-3 grid grid-cols-12 gap-4">
    <div class="col-span-12 md:col-span-3">
      <v-iconfield>
        <v-inputicon>
          <i class="pi pi-search" />
        </v-inputicon>
        <v-inputtext fluid v-model="filtros.texto" placeholder="Nombre o número del colaborador..." />
      </v-iconfield>
    </div>
    <div class="col-span-12 md:col-span-3">
      <v-floatlabel variant="on">
        <v-select
          fluid
          v-model="filtros.empresaId"
          :options="opciones?.empresas ?? []"
          optionLabel="nombre"
          optionValue="id"
          showClear
          filter
        />
        <label>Empresa</label>
      </v-floatlabel>
    </div>
    <div class="col-span-12 md:col-span-3">
      <v-floatlabel variant="on">
        <v-select
          fluid
          v-model="filtros.instructorId"
          :options="opciones?.instructores ?? []"
          optionLabel="nombre"
          optionValue="id"
          showClear
          filter
        />
        <label>Instructor</label>
      </v-floatlabel>
    </div>
    <div class="col-span-12 md:col-span-3">
      <v-floatlabel variant="on">
        <v-select
          fluid
          v-model="filtros.cursoId"
          :options="opciones?.cursos ?? []"
          optionLabel="nombre"
          optionValue="id"
          showClear
          filter
        />
        <label>Nombre del curso</label>
      </v-floatlabel>
    </div>
    <div class="col-span-6 md:col-span-2">
      <v-floatlabel variant="on">
        <v-select
          fluid
          v-model="filtros.modeloId"
          :options="opciones?.modelos ?? []"
          optionLabel="nombre"
          optionValue="id"
          showClear
          filter
        />
        <label>Modelo</label>
      </v-floatlabel>
    </div>
    <div class="col-span-6 md:col-span-2">
      <v-floatlabel variant="on">
        <v-select fluid v-model="filtros.anio" :options="anios" optionLabel="item" optionValue="value" showClear />
        <label>Año</label>
      </v-floatlabel>
    </div>
    <div class="col-span-6 md:col-span-2">
      <v-floatlabel variant="on">
        <v-select fluid v-model="filtros.vista" :options="opcionesVista" optionLabel="item" optionValue="value" />
        <label>Ver resultados</label>
      </v-floatlabel>
    </div>
    <div class="col-span-6 md:col-span-2 md:col-start-7">
      <v-button
        icon="pi pi-sliders-h"
        :label="avanzadosActivos ? `Búsqueda avanzada (${avanzadosActivos})` : 'Búsqueda avanzada'"
        size="small"
        severity="secondary"
        outlined
        class="w-full"
        @click="avanzada = true"
      />
    </div>
    <div class="col-span-6 md:col-span-2">
      <v-button icon="pi pi-times" label="Limpiar filtros" size="small" severity="secondary" text class="w-full" @click="limpiar" />
    </div>
    <div class="col-span-6 md:col-span-2" v-if="puedeExportar">
      <v-button
        icon="pi pi-external-link"
        label="Exportar"
        size="small"
        class="w-full bg-green-600! border-green-600! hover:bg-green-500! hover:border-green-500!"
        :loading="exportando"
        :disabled="!resultado?.total"
        @click="exportar"
      />
    </div>
  </div>

  <div class="mb-2 text-sm text-neutral-600 dark:text-zinc-400" v-if="resultado">
    {{ resultado.total }} {{ porPersona ? 'registros encontrados' : 'capacitaciones encontradas' }}.
    <span v-if="recortado">
      En pantalla se muestran los primeros {{ resultado.datos.length }}; el Excel incluye todos.
    </span>
  </div>

  <!-- Vista por capacitación -->
  <v-datatable
    v-if="!porPersona"
    :value="filasCapacitacion"
    dataKey="claseId"
    showGridlines
    size="small"
    responsiveLayout="scroll"
    rowHover
    paginator
    :rows="FILAS_POR_PAGINA"
    :rowsPerPageOptions="OPCIONES_FILAS"
    :loading="cargando"
  >
    <template #empty>
      <EsqueletoTabla v-if="cargando" />
      <template v-else>No se encontraron datos.</template>
    </template>
    <v-column field="claseId" header="ID" sortable />
    <v-column field="curso" header="Curso" sortable />
    <v-column field="fechaInicio" header="Fecha" sortable />
    <v-column field="estatus" header="Progreso" sortable>
      <template #body="{ data }: { data: IFilaCapacitacion }">
        <v-tag :value="estatusTexto(data.estatus)" :severity="severidadEstatus(data.estatus)" class="w-full" />
      </template>
    </v-column>
    <v-column field="instructor" header="Instructor" sortable />
    <v-column field="agente" header="Agente capacitador" sortable />
    <v-column field="empresa" header="Empresa" sortable />
    <v-column field="tipoCapacitacion" header="Tipo de capacitación" sortable />
    <v-column field="modalidad" header="Modalidad" sortable />
    <v-column field="division" header="División" sortable />
    <v-column field="ubicacion" header="Ubicación" sortable />
    <v-column field="inscritos" header="Inscritos" sortable />
    <v-column field="acreditados" header="Acreditados" sortable />
    <v-column header="Acciones" v-if="puedeVerCalendario">
      <template #body="{ data }: { data: IFilaCapacitacion }">
        <div class="flex justify-center">
          <v-button icon="pi pi-calendar" size="small" v-tooltip.top="'Ver en el calendario'" @click="verEnCalendario(data)" />
        </div>
      </template>
    </v-column>
  </v-datatable>

  <!-- Vista por persona (como "Cursos empleado", sin DC-3) -->
  <v-datatable
    v-else
    :value="filasPersona"
    dataKey="id"
    showGridlines
    size="small"
    responsiveLayout="scroll"
    rowHover
    paginator
    :rows="FILAS_POR_PAGINA"
    :rowsPerPageOptions="OPCIONES_FILAS"
    :loading="cargando"
  >
    <template #empty>
      <EsqueletoTabla v-if="cargando" />
      <template v-else>No se encontraron datos.</template>
    </template>
    <v-column field="colaborador" header="Colaborador" sortable />
    <v-column field="numeroEmpleado" header="Número empleado" sortable />
    <v-column field="curso" header="Curso" sortable />
    <v-column field="fechaInicio" header="Fecha" sortable />
    <v-column field="estatus" header="Progreso" sortable>
      <template #body="{ data }: { data: IFilaPersona }">
        <v-tag :value="estatusTexto(data.estatus)" :severity="severidadEstatus(data.estatus)" class="w-full" />
      </template>
    </v-column>
    <v-column field="calificacion" header="Calificación" sortable />
    <v-column field="estado" header="Estado" sortable>
      <template #body="{ data }: { data: IFilaPersona }">
        <v-tag :value="data.estado" :severity="severidadEstado(data.estado)" class="w-full" />
      </template>
    </v-column>
    <v-column field="instructor" header="Instructor" sortable />
    <v-column field="agente" header="Agente capacitador" sortable />
    <v-column field="empresa" header="Empresa" sortable />
    <v-column field="modalidad" header="Modalidad" sortable />
    <v-column field="division" header="División" sortable />
  </v-datatable>

  <!-- Búsqueda avanzada -->
  <v-dialog v-model:visible="avanzada" header="Búsqueda avanzada" :modal="true" :style="{ width: '760px' }" :breakpoints="{ '800px': '95vw' }">
    <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
      <div>
        <label>Tipo de capacitación</label>
        <v-select fluid v-model="filtros.tipoCapacitacion" :options="opcionesTipo" optionLabel="item" optionValue="value" showClear />
      </div>
      <div>
        <label>Agente capacitador</label>
        <v-select fluid v-model="filtros.agenteId" :options="opciones?.agentes ?? []" optionLabel="nombre" optionValue="id" showClear filter />
      </div>
      <div>
        <label>Modalidad de capacitación</label>
        <v-select fluid v-model="filtros.modalidad" :options="opcionesModalidad" optionLabel="item" optionValue="value" showClear />
      </div>
      <div>
        <label>División</label>
        <v-select fluid v-model="filtros.division" :options="opcionesDivision" optionLabel="item" optionValue="value" showClear />
      </div>
      <div>
        <label>Ubicación</label>
        <v-select fluid v-model="filtros.ubicacionId" :options="opciones?.ubicaciones ?? []" optionLabel="nombre" optionValue="id" showClear />
      </div>
      <div>
        <label>Fecha desde</label>
        <v-datepicker fluid showIcon v-model="filtros.desde" dateFormat="dd/mm/yy" showButtonBar />
      </div>
      <div>
        <label>Fecha hasta</label>
        <v-datepicker fluid showIcon v-model="filtros.hasta" dateFormat="dd/mm/yy" showButtonBar />
      </div>
      <div>
        <label>Area tematica</label>
        <v-select fluid v-model="filtros.areaTematicaId" :options="opciones?.areasTematicas ?? []" optionLabel="nombre" optionValue="id" showClear filter />
      </div>
      <div>
        <label>Ocupacion especifica</label>
        <v-select fluid v-model="filtros.ocupacionId" :options="opciones?.ocupaciones ?? []" optionLabel="nombre" optionValue="id" showClear filter />
      </div>
      <div>
        <label>Resultado</label>
        <v-select fluid v-model="filtros.resultado" :options="opcionesResultado" optionLabel="item" optionValue="value" showClear />
      </div>
      <div>
        <label>Con orden de trabajo</label>
        <v-select fluid v-model="filtros.conOrden" :options="opcionesSiNo" optionLabel="item" optionValue="value" showClear />
      </div>
      <div>
        <label>Departamento del colaborador</label>
        <v-select fluid v-model="filtros.departamentoId" :options="opciones?.departamentos ?? []" optionLabel="nombre" optionValue="id" showClear filter />
      </div>
      <div>
        <label>Sucursal del colaborador</label>
        <v-select fluid v-model="filtros.sucursalId" :options="opciones?.sucursales ?? []" optionLabel="nombre" optionValue="id" showClear filter />
      </div>
      <div>
        <label>Tipo de empleado</label>
        <v-select fluid v-model="filtros.tipoEmpleado" :options="opcionesTipoEmpleado" optionLabel="item" optionValue="value" showClear />
      </div>
    </div>
    <div class="mt-4 flex justify-end gap-2">
      <v-button label="Limpiar filtros" icon="pi pi-times" severity="secondary" text @click="limpiarAvanzados" />
      <v-button label="Buscar" icon="pi pi-search" @click="buscarAvanzada" />
    </div>
  </v-dialog>
</template>
