<script setup lang="ts">
// Reporte de auditoría de tutoriales (permiso Tutoriales.Reporte, Javier 22-dic-2026)
import { computed, ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import moment from 'moment'
import NavBar from '@/layout/NavBar.vue'
import { mensajeError } from '@/helper/mensajes'
import { getDetallePersona, getExcelReporte, getReporte, type FilaReportePersona } from '@/components/tutoriales/services/tutoriales'

const { data, isLoading } = useQuery({ queryKey: ['reporteTutoriales'], queryFn: getReporte })
const vista = ref<'personas' | 'videos' | 'preguntas'>('personas')
const filtro = ref('')
const estatus = ref<string | null>(null)
const ESTATUS = ['Aprobado', 'En curso', 'Sin iniciar', 'Exento']

const personas = computed(() => {
  const t = filtro.value.trim().toLowerCase()
  return (data.value?.personas ?? []).filter(
    (p) => (!estatus.value || p.estatus === estatus.value) && (!t || `${p.nombre} ${p.numero ?? ''} ${p.perfil}`.toLowerCase().includes(t)),
  )
})
const conteo = (e: string) => (data.value?.personas ?? []).filter((p) => p.estatus === e).length
const fecha = (f: string | null) => (f ? moment(f).format('DD/MM/YYYY HH:mm') : '')
const severidad = (e: string) => (e === 'Aprobado' ? 'success' : e === 'En curso' ? 'info' : e === 'Exento' ? 'secondary' : 'warn')

const descargando = ref(false)
const excel = async () => {
  descargando.value = true
  try {
    const blob = await getExcelReporte()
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
  <div class="px-3 pb-6 flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap gap-2" role="tablist">
        <v-button role="tab" :aria-selected="vista === 'personas'" label="Por persona" icon="pi pi-users" size="small" :outlined="vista !== 'personas'" @click="vista = 'personas'" />
        <v-button role="tab" :aria-selected="vista === 'videos'" label="Por video" icon="pi pi-video" size="small" :outlined="vista !== 'videos'" @click="vista = 'videos'" />
        <v-button role="tab" :aria-selected="vista === 'preguntas'" label="Preguntas más falladas" icon="pi pi-chart-bar" size="small" :outlined="vista !== 'preguntas'" @click="vista = 'preguntas'" />
      </div>
      <v-button label="Exportar Excel" icon="pi pi-file-excel" size="small" :loading="descargando" @click="excel" />
    </div>

    <template v-if="vista === 'personas'">
      <div class="flex flex-wrap gap-2 items-center">
        <v-iconfield>
          <v-inputicon class="pi pi-search" />
          <v-inputtext v-model="filtro" placeholder="Nombre, número o perfil" aria-label="Buscar persona" />
        </v-iconfield>
        <v-button
          v-for="e in ESTATUS"
          :key="e"
          :label="`${e} (${conteo(e)})`"
          size="small"
          :outlined="estatus !== e"
          severity="secondary"
          @click="estatus = estatus === e ? null : e"
        />
      </div>
      <v-datatable :value="personas" :loading="isLoading" size="small" paginator :rows="15" dataKey="id" stripedRows sortMode="single">
        <template #empty>Sin personas.</template>
        <v-column field="numero" header="Número" sortable />
        <v-column field="nombre" header="Nombre" sortable />
        <v-column field="perfil" header="Perfil" sortable />
        <v-column field="estatus" header="Estatus" sortable>
          <template #body="{ data: p }"><v-tag :value="p.estatus" :severity="severidad(p.estatus)" /></template>
        </v-column>
        <v-column header="Videos"><template #body="{ data: p }">{{ p.videosVistos }} de {{ p.videosInduccion }}</template></v-column>
        <v-column field="intentos" header="Intentos" sortable />
        <v-column field="ultimaCalificacion" header="Última calificación" sortable />
        <v-column header="Aprobó el"><template #body="{ data: p }">{{ fecha(p.aprobadaEn) }}</template></v-column>
        <v-column header="" style="width: 4rem">
          <template #body="{ data: p }">
            <v-button icon="pi pi-search" text rounded size="small" aria-label="Detalle" v-tooltip.top="'Detalle'" @click="verDetalle(p)" />
          </template>
        </v-column>
      </v-datatable>
    </template>

    <v-datatable v-else-if="vista === 'videos'" :value="data?.videos ?? []" :loading="isLoading" size="small" dataKey="id" stripedRows>
      <v-column field="titulo" header="Video" />
      <v-column field="tipo" header="Tipo" />
      <v-column field="perfiles" header="Perfiles" />
      <v-column field="completos" header="Lo vieron completo" />
      <v-column field="enCurso" header="A medias" />
      <v-column field="sirvio" header="Me sirvió" />
      <v-column field="noSirvio" header="No me sirvió" />
      <v-column field="dudas" header="Dudas" />
    </v-datatable>

    <v-datatable v-else :value="data?.preguntas ?? []" :loading="isLoading" size="small" dataKey="id" stripedRows paginator :rows="15">
      <v-column field="pregunta" header="Pregunta" />
      <v-column field="video" header="Video" />
      <v-column field="veces" header="Veces presentada" />
      <v-column field="falladas" header="Veces fallada" />
      <v-column header="% de fallo"><template #body="{ data: q }">{{ q.porcentajeFallo ?? 0 }} %</template></v-column>
    </v-datatable>

    <v-dialog :visible="!!detalle" modal :header="detalle?.persona?.nombre" :style="{ width: '50rem' }" :breakpoints="{ '960px': '95vw' }" @update:visible="(v: boolean) => !v && (detalle = null)">
      <div v-if="detalle" class="flex flex-col gap-4">
        <div class="text-sm!">{{ detalle.persona.numero }} · {{ detalle.persona.perfil }}<span v-if="detalle.estado.exento"> · exento</span></div>
        <section>
          <h3 class="m-0 mb-2 text-base! font-semibold">Videos</h3>
          <v-datatable :value="detalle.avance" size="small">
            <template #empty>No ha abierto ningún video.</template>
            <v-column field="titulo" header="Video" />
            <v-column header="Visto"><template #body="{ data: a }">{{ a.completado ? 'Completo' : `${a.maxVistoSeg} de ${a.duracionSeg} s` }}</template></v-column>
            <v-column header="Inicio"><template #body="{ data: a }">{{ fecha(a.iniciadoEn) }}</template></v-column>
            <v-column header="Terminó"><template #body="{ data: a }">{{ fecha(a.completadoEn) }}</template></v-column>
          </v-datatable>
        </section>
        <section>
          <h3 class="m-0 mb-2 text-base! font-semibold">Evaluaciones</h3>
          <v-datatable :value="detalle.evaluaciones" size="small">
            <template #empty>No ha presentado evaluaciones.</template>
            <v-column header="Tipo"><template #body="{ data: e }">{{ e.tipo === 'INDUCCION' ? 'Inducción' : `Novedad: ${e.video}` }}</template></v-column>
            <v-column header="Fecha"><template #body="{ data: e }">{{ fecha(e.terminada ?? e.iniciada) }}</template></v-column>
            <v-column field="calificacion" header="Calificación" />
            <v-column header="Resultado"><template #body="{ data: e }"><v-tag :value="e.terminada ? (e.aprobada ? 'Aprobada' : 'No aprobada') : 'Sin terminar'" :severity="e.aprobada ? 'success' : 'warn'" /></template></v-column>
            <v-column header="Falló"><template #body="{ data: e }"><ul class="m-0 pl-4 text-xs!"><li v-for="(f, i) in e.falladas" :key="i">{{ f }}</li></ul></template></v-column>
          </v-datatable>
        </section>
      </div>
    </v-dialog>
  </div>
</template>
