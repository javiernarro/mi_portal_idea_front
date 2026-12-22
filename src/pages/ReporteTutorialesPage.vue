<script setup lang="ts">
// Reporte de auditoría de tutoriales (permiso Tutoriales.Reporte, Javier 22-dic-2026)
import { computed, ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import moment from 'moment'
import NavBar from '@/layout/NavBar.vue'
import { mensajeError } from '@/helper/mensajes'
import { conPasos, PASOS_EXCEL } from '@/helper/pasos'
import { getDetallePersona, getExcelReporte, getReporte, type FilaReportePersona } from '@/components/tutoriales/services/tutoriales'

const { data, isLoading } = useQuery({ queryKey: ['reporteTutoriales'], queryFn: getReporte })
const vista = ref<'personas' | 'videos' | 'preguntas'>('personas')
const filtro = ref('')
const estatus = ref<string>('todos')
const ESTATUS = ['Aprobado', 'En curso', 'Sin iniciar', 'Exento']
const opcionesEstatus = computed(() => [
  { item: 'Todos', value: 'todos' },
  ...ESTATUS.map((e) => ({ item: `${e} (${conteo(e)})`, value: e })),
])
const pestanas = [
  { id: 'personas', texto: 'Por persona' },
  { id: 'videos', texto: 'Por video' },
  { id: 'preguntas', texto: 'Preguntas más falladas' },
] as const

const personas = computed(() => {
  const t = filtro.value.trim().toLowerCase()
  return (data.value?.personas ?? []).filter(
    (p) => (estatus.value === 'todos' || p.estatus === estatus.value) && (!t || `${p.nombre} ${p.numero ?? ''} ${p.perfil}`.toLowerCase().includes(t)),
  )
})
const conteo = (e: string) => (data.value?.personas ?? []).filter((p) => p.estatus === e).length
const fecha = (f: string | null) => (f ? moment(f).format('DD/MM/YYYY HH:mm') : '')
const severidad = (e: string) => (e === 'Aprobado' ? 'success' : e === 'En curso' ? 'info' : e === 'Exento' ? '' : 'warn')

const descargando = ref(false)
const excel = async () => {
  descargando.value = true
  try {
    const blob = await conPasos('Exportando reporte de tutoriales', PASOS_EXCEL, () => getExcelReporte())
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Reporte tutoriales ${moment().format('YYYY-MM-DD')}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
  } catch {
    mensajeError('No se pudo generar el Excel.')
  } finally {
    descargando.value = false
  }
}

// Detalle de una persona
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- detalle de solo lectura que viene del servidor
const detalle = ref<any>(null)
const verDetalle = async (p: FilaReportePersona) => {
  try {
    detalle.value = await getDetallePersona(p.id)
  } catch {
    mensajeError('No se pudo abrir el detalle.')
  }
}
</script>

<template>
  <NavBar titulo="Reporte de tutoriales" />

  <nav
    class="inline-flex flex-wrap gap-1 bg-white dark:bg-zinc-800 rounded-full p-1 mb-3 shadow-2xs"
    role="tablist"
    aria-label="Vista del reporte"
  >
    <button
      v-for="p in pestanas"
      :key="p.id"
      type="button"
      role="tab"
      :aria-selected="vista === p.id"
      class="flex items-center gap-2 rounded-full px-4 py-1.5 text-sm! transition-colors duration-200 cursor-pointer"
      :class="
        vista === p.id
          ? 'bg-[#283d98] text-white dark:bg-[#8ea0f0] dark:text-zinc-900'
          : 'text-neutral-700 hover:bg-neutral-100 dark:text-zinc-200 dark:hover:bg-zinc-700'
      "
      @click="vista = p.id"
    >
      {{ p.texto }}
    </button>
  </nav>

  <v-card>
    <template #title></template>
    <template #content>
      <v-datatable
        v-if="vista === 'personas'"
        :value="personas"
        :loading="isLoading"
        dataKey="id"
        showGridlines
        size="small"
        class="p-datatable-sm"
        responsiveLayout="scroll"
        rowHover
        paginator
        :rows="20"
        :rowsPerPageOptions="[20, 40, 60]"
      >
        <template #header>
          <div class="grid grid-cols-12 gap-4">
            <div class="col-span-3">
              <v-iconfield>
                <v-inputicon>
                  <i class="pi pi-search" />
                </v-inputicon>
                <v-inputtext fluid v-model="filtro" placeholder="Buscar..." />
              </v-iconfield>
            </div>
            <div class="col-span-3">
              <v-floatlabel variant="on">
                <v-select
                  inputId="rt-estatus"
                  fluid
                  v-model="estatus"
                  :options="opcionesEstatus"
                  optionLabel="item"
                  optionValue="value"
                />
                <label for="rt-estatus">Estatus</label>
              </v-floatlabel>
            </div>
            <div class="col-span-2 col-start-11">
              <v-button
                icon="pi pi-external-link"
                label="Exportar"
                size="small"
                class="w-full bg-green-600! border-green-600! hover:bg-green-500! hover:border-green-500!"
                :loading="descargando"
                @click="excel"
              />
            </div>
          </div>
        </template>
        <template #empty> No se encontraron datos. </template>
        <template #loading>
          <div class="flex flex-col items-center justify-center">
            <v-progressspinner />
            <span class="text-3xl! text-white">Cargando datos...</span>
          </div>
        </template>
        <v-column field="numero" header="Numero empleado" sortable />
        <v-column field="nombre" header="Nombre" sortable />
        <v-column field="perfil" header="Perfil" sortable />
        <v-column field="estatus" header="Estatus" sortable>
          <template #body="{ data: p }"><v-tag class="w-full" :value="p.estatus" :severity="severidad(p.estatus)" /></template>
        </v-column>
        <v-column field="videosVistos" header="Videos vistos" sortable>
          <template #body="{ data: p }">{{ p.videosVistos }} de {{ p.videosInduccion }}</template>
        </v-column>
        <v-column field="intentos" header="Intentos" sortable />
        <v-column field="ultimaCalificacion" header="Última calificación" sortable />
        <v-column field="aprobadaEn" header="Aprobó el" sortable>
          <template #body="{ data: p }">{{ fecha(p.aprobadaEn) }}</template>
        </v-column>
        <v-column header="Acciones">
          <template #body="{ data: p }">
            <div class="flex gap-2 justify-center">
              <v-button icon="pi pi-list" size="small" v-tooltip.top="'Detalle'" @click="verDetalle(p)" />
            </div>
          </template>
        </v-column>
      </v-datatable>

      <v-datatable
        v-else-if="vista === 'videos'"
        :value="data?.videos ?? []"
        :loading="isLoading"
        dataKey="id"
        showGridlines
        size="small"
        class="p-datatable-sm"
        responsiveLayout="scroll"
        rowHover
      >
        <template #empty> No se encontraron datos. </template>
        <v-column field="titulo" header="Video" sortable />
        <v-column field="tipo" header="Tipo" sortable />
        <v-column field="perfiles" header="Perfiles" sortable />
        <v-column field="completos" header="Lo vieron completo" sortable />
        <v-column field="enCurso" header="A medias" sortable />
        <v-column field="sirvio" header="Le sirvió" sortable />
        <v-column field="noSirvio" header="No le sirvió" sortable />
        <v-column field="dudas" header="Dudas" sortable />
      </v-datatable>

      <v-datatable
        v-else
        :value="data?.preguntas ?? []"
        :loading="isLoading"
        dataKey="id"
        showGridlines
        size="small"
        class="p-datatable-sm"
        responsiveLayout="scroll"
        rowHover
        paginator
        :rows="20"
        :rowsPerPageOptions="[20, 40, 60]"
      >
        <template #empty> No se encontraron datos. </template>
        <v-column field="pregunta" header="Pregunta" sortable />
        <v-column field="video" header="Video" sortable />
        <v-column field="veces" header="Veces presentada" sortable />
        <v-column field="falladas" header="Veces fallada" sortable />
        <v-column field="porcentajeFallo" header="% de fallo" sortable>
          <template #body="{ data: q }">{{ q.porcentajeFallo ?? 0 }} %</template>
        </v-column>
      </v-datatable>
    </template>
  </v-card>

  <v-dialog
    :visible="!!detalle"
    :style="{ width: '60%' }"
    :header="detalle?.persona?.nombre"
    :modal="true"
    @update:visible="(v: boolean) => !v && (detalle = null)"
  >
    <div v-if="detalle" class="grid grid-cols-1 gap-5">
      <p class="m-0">
        {{ detalle.persona.numero }} · {{ detalle.persona.perfil }}<span v-if="detalle.estado.exento"> · Exento</span>
      </p>
      <v-fieldset legend="Videos">
        <v-datatable :value="detalle.avance" showGridlines size="small" class="p-datatable-sm" responsiveLayout="scroll">
          <template #empty> No se encontraron datos. </template>
          <v-column field="titulo" header="Video" />
          <v-column header="Visto">
            <template #body="{ data: a }">{{ a.completado ? 'Completo' : `${a.maxVistoSeg} de ${a.duracionSeg} s` }}</template>
          </v-column>
          <v-column header="Inicio"><template #body="{ data: a }">{{ fecha(a.iniciadoEn) }}</template></v-column>
          <v-column header="Terminó"><template #body="{ data: a }">{{ fecha(a.completadoEn) }}</template></v-column>
        </v-datatable>
      </v-fieldset>
      <v-fieldset legend="Evaluaciones">
        <v-datatable :value="detalle.evaluaciones" showGridlines size="small" class="p-datatable-sm" responsiveLayout="scroll">
          <template #empty> No se encontraron datos. </template>
          <v-column header="Tipo">
            <template #body="{ data: e }">{{ e.tipo === 'INDUCCION' ? 'Inducción' : `Novedad: ${e.video}` }}</template>
          </v-column>
          <v-column header="Fecha"><template #body="{ data: e }">{{ fecha(e.terminada ?? e.iniciada) }}</template></v-column>
          <v-column field="calificacion" header="Calificación" />
          <v-column header="Resultado">
            <template #body="{ data: e }">
              <v-tag
                class="w-full"
                :value="e.terminada ? (e.aprobada ? 'Aprobada' : 'No aprobada') : 'Sin terminar'"
                :severity="e.aprobada ? 'success' : e.terminada ? 'danger' : 'warn'"
              />
            </template>
          </v-column>
          <v-column header="Falló">
            <template #body="{ data: e }">
              <ul class="m-0 pl-4"><li v-for="(f, i) in e.falladas" :key="i">{{ f }}</li></ul>
            </template>
          </v-column>
        </v-datatable>
      </v-fieldset>
    </div>
  </v-dialog>
</template>

<style scoped></style>
