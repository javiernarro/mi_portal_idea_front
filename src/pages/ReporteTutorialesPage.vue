<script setup lang="ts">
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
// Reporte de auditoría de tutoriales (permiso Tutoriales.Reporte, Javier 22-dic-2026)
import { computed, ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import moment from 'moment'
import NavBar from '@/layout/NavBar.vue'
import { mensajeError } from '@/helper/mensajes'
import { conPasos, PASOS_EXCEL } from '@/helper/pasos'
import {
  getDetallePersona,
  getExcelReporte,
  getReporte,
  type FilaReportePersona,
} from '@/components/tutoriales/services/tutoriales'

const { data, isLoading } = useQuery({ queryKey: ['reporteTutoriales'], queryFn: getReporte })
const vista = ref<'personas' | 'videos' | 'preguntas'>('personas')
const filtro = ref('')
const estatus = ref<string>('todos')
// Refero 6.5.1: resumen arriba que filtra al dar clic (reemplaza el select de Estatus).
// "No aprobado" se distingue en pantalla: va en curso, ya presentó la evaluación y no la ha aprobado.
const estado = (p: FilaReportePersona) =>
  p.estatus === 'En curso' && p.intentos > 0 && !p.aprobadaEn ? 'No aprobado' : p.estatus
const RESUMEN = [
  { valor: 'todos', texto: 'personas', clase: 'text-[#283d98] dark:text-[#8ea0f0]' },
  { valor: 'Aprobado', texto: 'aprobaron', clase: 'text-green-600 dark:text-green-400' },
  { valor: 'En curso', texto: 'en curso', clase: 'text-sky-600 dark:text-sky-400' },
  { valor: 'No aprobado', texto: 'no aprobados', clase: 'text-red-600 dark:text-red-400' },
  { valor: 'Sin iniciar', texto: 'sin iniciar', clase: 'text-neutral-500 dark:text-zinc-400' },
  { valor: 'Exento', texto: 'exentos', clase: 'text-neutral-500 dark:text-zinc-400' },
]
const resumen = computed(() =>
  RESUMEN.map((r) => ({
    ...r,
    cuenta: r.valor === 'todos' ? (data.value?.personas.length ?? 0) : conteo(r.valor),
  })).filter((r) => r.valor !== 'Exento' || r.cuenta > 0),
)
const PUNTO: Record<string, string> = {
  Aprobado: 'bg-green-500',
  'En curso': 'bg-sky-500',
  'No aprobado': 'bg-red-500',
  'Sin iniciar': 'bg-neutral-400',
  Exento: 'bg-neutral-400',
}
const pct = (a: number, b: number) => (a + b ? Math.round((a * 100) / (a + b)) : 0)
const pestanas = [
  { id: 'personas', texto: 'Por persona' },
  { id: 'videos', texto: 'Por video' },
  { id: 'preguntas', texto: 'Preguntas más falladas' },
] as const

const personas = computed(() => {
  const t = filtro.value.trim().toLowerCase()
  return (data.value?.personas ?? []).filter(
    (p) =>
      (estatus.value === 'todos' || estado(p) === estatus.value) &&
      (!t || `${p.nombre} ${p.numero ?? ''} ${p.perfil}`.toLowerCase().includes(t)),
  )
})
const conteo = (e: string) => (data.value?.personas ?? []).filter((p) => estado(p) === e).length
const fecha = (f: string | null) => (f ? moment(f).format('DD/MM/YYYY HH:mm') : '')

const descargando = ref(false)
const excel = async () => {
  descargando.value = true
  try {
    const blob = await conPasos('Exportando reporte de tutoriales', PASOS_EXCEL, () =>
      getExcelReporte(),
    )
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

  <div v-if="vista === 'personas' && data" class="flex flex-wrap gap-3 mb-3">
    <button
      v-for="r in resumen"
      :key="r.valor"
      type="button"
      class="flex-1 min-w-36 text-left rounded-xl bg-white dark:bg-zinc-800 px-4 py-2.5 border-2 transition-colors duration-200 cursor-pointer"
      :class="
        estatus === r.valor
          ? 'border-[#283d98] dark:border-[#8ea0f0]'
          : 'border-transparent hover:border-neutral-300 dark:hover:border-zinc-600'
      "
      :aria-pressed="estatus === r.valor"
      @click="estatus = r.valor"
    >
      <div class="text-2xl! font-bold tracking-tight tabular-nums" :class="r.clase">
        {{ r.cuenta }}
      </div>
      <div class="text-xs! text-neutral-500 dark:text-zinc-400">{{ r.texto }}</div>
    </button>
  </div>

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
        :rows="FILAS_POR_PAGINA"
        :rowsPerPageOptions="OPCIONES_FILAS"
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
        <v-column field="numero" header="Número de empleado" sortable />
        <v-column field="nombre" header="Nombre" sortable>
          <template #body="{ data: p }"
            ><span class="font-semibold">{{ p.nombre }}</span></template
          >
        </v-column>
        <v-column field="perfil" header="Perfil" sortable />
        <v-column field="estatus" header="Estatus" sortable>
          <template #body="{ data: p }">
            <span class="flex items-center gap-1.5 whitespace-nowrap">
              <span class="w-2 h-2 rounded-full" :class="PUNTO[estado(p)]"></span>{{ estado(p) }}
            </span>
          </template>
        </v-column>
        <!-- Avance: un segmento por video de inducción (Refero 6.5.2) -->
        <v-column field="videosVistos" header="Avance" sortable>
          <template #body="{ data: p }">
            <div class="flex items-center gap-2 whitespace-nowrap">
              <div v-if="p.videosInduccion" class="flex gap-0.5 w-20" aria-hidden="true">
                <span
                  v-for="n in Math.min(p.videosInduccion, 12)"
                  :key="n"
                  class="h-1.5 flex-1 rounded-full"
                  :class="
                    n <=
                    Math.round(
                      (p.videosVistos * Math.min(p.videosInduccion, 12)) / p.videosInduccion,
                    )
                      ? 'bg-[#283d98] dark:bg-[#8ea0f0]'
                      : 'bg-neutral-200 dark:bg-zinc-700'
                  "
                ></span>
              </div>
              <span class="tabular-nums text-neutral-500 dark:text-zinc-400"
                >{{ p.videosVistos }}/{{ p.videosInduccion }}</span
              >
            </div>
          </template>
        </v-column>
        <v-column field="intentos" header="Intentos" sortable>
          <template #body="{ data: p }">
            <span v-if="p.intentos">{{ p.intentos }}</span>
            <span v-else class="text-neutral-400 dark:text-zinc-500">—</span>
          </template>
        </v-column>
        <v-column field="ultimaCalificacion" header="Última calificación" sortable>
          <template #body="{ data: p }">
            <b
              v-if="p.ultimaCalificacion !== null && p.ultimaCalificacion !== undefined"
              :class="
                p.ultimaCalificacion >= 100
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-red-600 dark:text-red-400'
              "
              >{{ p.ultimaCalificacion }}</b
            >
            <span v-else class="text-neutral-400 dark:text-zinc-500">—</span>
          </template>
        </v-column>
        <v-column field="aprobadaEn" header="Aprobó el" sortable>
          <template #body="{ data: p }">
            <span v-if="p.aprobadaEn">{{ fecha(p.aprobadaEn) }}</span>
            <span v-else class="text-neutral-400 dark:text-zinc-500">—</span>
          </template>
        </v-column>
        <v-column header="Acciones">
          <template #body="{ data: p }">
            <div class="flex gap-2 justify-center">
              <v-button
                icon="pi pi-list"
                size="small"
                v-tooltip.top="'Detalle'"
                @click="verDetalle(p)"
              />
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
        <!-- ¿Le sirvió?: barra verde/roja (Refero 6.5.4) -->
        <v-column field="sirvio" header="¿Le sirvió?" sortable>
          <template #body="{ data: v }">
            <div class="flex items-center gap-2 whitespace-nowrap">
              <div
                class="flex w-28 h-1.5 rounded-full overflow-hidden bg-neutral-200 dark:bg-zinc-700"
              >
                <div
                  class="bg-green-600 dark:bg-green-400"
                  :style="{ width: pct(v.sirvio, v.noSirvio) + '%' }"
                ></div>
                <div
                  v-if="v.noSirvio"
                  class="bg-red-600 dark:bg-red-400"
                  :style="{ width: 100 - pct(v.sirvio, v.noSirvio) + '%' }"
                ></div>
              </div>
              <span class="text-xs! text-neutral-500 dark:text-zinc-400 tabular-nums">
                <i class="pi pi-thumbs-up text-xs!"></i> {{ v.sirvio }} ·
                <i class="pi pi-thumbs-down text-xs!"></i>
                {{ v.noSirvio }}
              </span>
            </div>
          </template>
        </v-column>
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
        :rows="FILAS_POR_PAGINA"
        :rowsPerPageOptions="OPCIONES_FILAS"
      >
        <template #empty> No se encontraron datos. </template>
        <v-column field="pregunta" header="Pregunta" sortable />
        <v-column field="video" header="Video" sortable />
        <v-column field="veces" header="Veces presentada" sortable />
        <v-column field="falladas" header="Veces fallada" sortable />
        <v-column field="porcentajeFallo" header="% de fallo" sortable>
          <template #body="{ data: q }">
            <div class="flex items-center gap-2 whitespace-nowrap">
              <div class="w-24 h-1.5 rounded-full bg-neutral-200 dark:bg-zinc-700">
                <div
                  class="h-full rounded-full bg-red-600 dark:bg-red-400"
                  :style="{ width: (q.porcentajeFallo ?? 0) + '%' }"
                ></div>
              </div>
              <span class="tabular-nums">{{ q.porcentajeFallo ?? 0 }} %</span>
            </div>
          </template>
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
        {{ detalle.persona.numero }} · {{ detalle.persona.perfil
        }}<span v-if="detalle.estado.exento"> · Exento</span>
      </p>
      <v-fieldset legend="Videos">
        <v-datatable
          :value="detalle.avance"
          showGridlines
          size="small"
          class="p-datatable-sm"
          responsiveLayout="scroll"
        >
          <template #empty> No se encontraron datos. </template>
          <v-column field="titulo" header="Video" />
          <v-column header="Visto">
            <template #body="{ data: a }">{{
              a.completado ? 'Completo' : `${a.maxVistoSeg} de ${a.duracionSeg} s`
            }}</template>
          </v-column>
          <v-column header="Inicio"
            ><template #body="{ data: a }">{{ fecha(a.iniciadoEn) }}</template></v-column
          >
          <v-column header="Terminó"
            ><template #body="{ data: a }">{{ fecha(a.completadoEn) }}</template></v-column
          >
        </v-datatable>
      </v-fieldset>
      <v-fieldset legend="Evaluaciones">
        <v-datatable
          :value="detalle.evaluaciones"
          showGridlines
          size="small"
          class="p-datatable-sm"
          responsiveLayout="scroll"
        >
          <template #empty> No se encontraron datos. </template>
          <v-column header="Tipo">
            <template #body="{ data: e }">{{
              e.tipo === 'INDUCCION' ? 'Inducción' : `Novedad: ${e.video}`
            }}</template>
          </v-column>
          <v-column header="Fecha"
            ><template #body="{ data: e }">{{
              fecha(e.terminada ?? e.iniciada)
            }}</template></v-column
          >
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
              <ul class="m-0 pl-4">
                <li v-for="(f, i) in e.falladas" :key="i">{{ f }}</li>
              </ul>
            </template>
          </v-column>
        </v-datatable>
      </v-fieldset>
    </div>
  </v-dialog>
</template>

<style scoped></style>
