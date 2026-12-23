<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import useClases from '../composables/useClases'
import router from '@/router'
import type { IClase } from '../interfaces/clase'
import { parseLocalDate } from '@/helper/parseLocalDate'
import moment from 'moment'
import { verificarPermiso } from '@/guards/verificarPermiso'
import useEliminar from '../composables/useEliminar'
import useDesenlazar from '../composables/useDesenlazar'

const { data: clases, inicio, fin, isLoading } = useClases()
const { eliminar } = useEliminar()
const { desenlazar } = useDesenlazar()
const today = new Date()
const view = ref(new Date(today.getFullYear(), today.getMonth(), 1))
const selectedDate = ref(new Date(today.getFullYear(), today.getMonth(), today.getDate()))

const weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

const monthTitle = computed(() =>
  view.value.toLocaleString('es-ES', { month: 'long', year: 'numeric' }),
)

// "DD/MM" para mostrar el rango de clases de varios días
const fechaCorta = (fecha?: string | Date) => {
  if (!fecha) return ''
  const d = parseLocalDate(fecha)
  const dia = String(d.getDate()).padStart(2, '0')
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  return `${dia}/${mes}`
}

// Colores y etiqueta según el estatus de la clase. "Por calificar" (finalizada, sin calificar y sin agente
// externo) va en violeta suave; "pendiente" se llama "Programado" (Javier, revisión te5t 22-dic-2026).
// Refero (Javier, 23-dic-2026): un solo color por clase (franja izquierda + botón), sin relleno ni sombra;
// "Programado" con borde punteado porque aún no ocurre.
const ESTATUS = {
  porCalificar: {
    severity: 'help',
    borderClass: 'border-purple-300 border-l-purple-500 dark:border-purple-800 dark:border-l-purple-400',
    textoClass: 'text-purple-800 dark:text-purple-200',
    label: 'Por calificar',
    muestra: 'border-purple-400 dark:border-purple-400',
  },
  finalizada: {
    severity: 'success',
    borderClass: 'border-green-300 border-l-green-500 dark:border-green-800 dark:border-l-green-400',
    textoClass: 'text-green-800 dark:text-green-200',
    label: 'Finalizada',
    muestra: 'border-green-500 dark:border-green-400',
  },
  enCurso: {
    severity: 'warn',
    borderClass: 'border-orange-300 border-l-orange-500 dark:border-orange-800 dark:border-l-orange-400',
    textoClass: 'text-orange-800 dark:text-orange-200',
    label: 'En curso',
    muestra: 'border-orange-500 dark:border-orange-400',
  },
  programado: {
    severity: 'info',
    borderClass: 'border-dashed border-sky-300 [border-left-style:solid] border-l-sky-500 dark:border-sky-700 dark:border-l-sky-400',
    textoClass: 'text-sky-800 dark:text-sky-200',
    label: 'Programado',
    muestra: 'border-dashed border-sky-500 dark:border-sky-400',
  },
} as const

const estiloEstatus = (clase?: IClase) => {
  const e = clase?.estatus?.toLowerCase()
  if (e === 'finalizada' && !clase?.calificada && !clase?.agenteId) return ESTATUS.porCalificar
  if (e === 'finalizada') return ESTATUS.finalizada
  if (e === 'en curso') return ESTATUS.enCurso
  return ESTATUS.programado
}

const verDetalle = (id: number) => {
  router.push({ name: 'ver-clase', params: { id } })
}

const menuItems = (clase: IClase) => {
  const finalizada = clase.estatus?.toLowerCase() === 'finalizada'
  const enCurso = clase.estatus?.toLowerCase() === 'en curso'
  const enlazada = clase.enlazada

  const items = [
    {
      label: 'Ver detalle',
      icon: 'pi pi-eye',
      command: () => {
        verDetalle(clase.id)
      },
    },
    {
      label: 'Instructores',
      icon: 'pi pi-user-plus',
      command: () => {
        router.push({ name: 'lista-instructores', params: { id: clase.id } })
      },
    },
    {
      label: 'Empleados / Alumnos',
      icon: 'pi pi-users',
      command: () => {
        router.push({ name: 'lista-alumnos', params: { id: clase.id } })
      },
    },
  ]

  // Lote 3: también lo ven los perfiles con el interruptor "Ver evidencias de clases"
  if (verificarPermiso('Clases.Modificar.Archivos') || verificarPermiso('Clases.Ver.Evidencias'))
    items.push({
      label: 'Archivos de clase',
      icon: 'pi pi-file',
      command: () => {
        router.push({ name: 'archivos-clase', params: { id: clase.id } })
      },
    })

  if (verificarPermiso('Clases.Modificar') && !finalizada && !enCurso)
    items.push({
      label: 'Modificar',
      icon: 'pi pi-pencil',
      command: () => {
        router.push({ name: 'modificar-clase', params: { id: clase.id } })
      },
    })

  if (verificarPermiso('Clases.Enlazar') && !enlazada && !enCurso && !finalizada)
    items.push({
      label: 'Enlazar clase',
      icon: 'pi pi-link',
      command: () => {
        router.push({ name: 'enlazar-clase', params: { id: clase.id } })
      },
    })

  if (verificarPermiso('Clases.Desenlazar') && enlazada && !enCurso && !finalizada)
    items.push({
      label: 'Desenlazar',
      icon: 'pi pi-times',
      command: () => {
        desenlazar(clase.id)
      },
    })

  // Agentes externos (Javier, 15-dic-2026): no se califica; se cargan las DC-3 del agente
  if (clase.agenteId && verificarPermiso('Clases.Cargar.DocumentosAgente'))
    items.push({
      label: 'Documentos del agente',
      icon: 'pi pi-file-check',
      command: () => {
        router.push({ name: 'documentos-agente', params: { id: clase.id } })
      },
    })

  if (verificarPermiso('Clases.Calificar') && finalizada && (!clase.agenteId || clase.calificada))
    items.push({
      label: clase.calificada || clase.agenteId ? 'Ver calificaciones' : 'Subir calificaciones',
      icon: 'pi pi-check',
      command: () => {
        router.push({ name: 'calificar-clase', params: { id: clase.id } })
      },
    })

  if (verificarPermiso('Clases.Bitacora'))
    items.push({
      label: 'Ver bitácora',
      icon: 'pi pi-list',
      command: () => {
        router.push({ name: 'bitacora-clase', params: { id: clase.id } })
      },
    })

  if (verificarPermiso('Clases.Eliminar') && !finalizada && !enCurso)
    items.push({
      label: 'Eliminar',
      icon: 'pi pi-trash',
      command: () => {
        eliminar(clase)
      },
    })

  return items
}

// "+N más": lista de las clases que no caben ese día
const panelMas = ref()
const listaMas = ref<Segmento[]>([])
const abrirMas = (evento: Event, lista: Segmento[]) => {
  listaMas.value = lista
  panelMas.value?.toggle(evento)
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function addMonths(d: Date, n: number) {
  const date = new Date(d.getFullYear(), d.getMonth() + n, 1)
  inicio.value = moment(date).format('YYYY-MM-DD')
  fin.value = moment(date).add(1, 'month').endOf('month').format('YYYY-MM-DD')
  return date
}

// Paso 2 (3-dic-2026): los avisos abren el calendario en el mes de la capacitación (?fecha=AAAA-MM-DD)
const route = useRoute()
const irAFecha = (fecha: unknown) => {
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return
  const d = parseLocalDate(fecha)
  if (isNaN(d.getTime())) return
  view.value = new Date(d.getFullYear(), d.getMonth(), 1)
  selectedDate.value = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  inicio.value = moment(view.value).format('YYYY-MM-DD')
  fin.value = moment(view.value).add(1, 'month').endOf('month').format('YYYY-MM-DD')
}
watch(() => route.query.fecha, irAFecha, { immediate: true })

function prevMonth() {
  view.value = addMonths(view.value, -1)
}

function nextMonth() {
  view.value = addMonths(view.value, 1)
}

function goToday() {
  view.value = new Date(today.getFullYear(), today.getMonth(), 1)
  selectedDate.value = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  inicio.value = moment(view.value).format('YYYY-MM-DD')
  fin.value = moment(view.value).add(1, 'month').endOf('month').format('YYYY-MM-DD')
}

function isoDate(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function isPastDate(d: Date): boolean {
  const dateToCheck = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return dateToCheck < todayDate
}

interface DiaCalendario {
  date: Date
  otherMonth: boolean
  isToday: boolean
  isPast: boolean
  key: string
}

interface Segmento {
  clase: IClase
  startCol: number
  endCol: number
  spanCols: number
  isStart: boolean
  isEnd: boolean
  isMultiDay: boolean
  totalDias: number
  carril: number
}

// Refero: cada semana muestra hasta 3 clases por día; las demás quedan en "+N más" para que la semana no crezca
const CARRILES = 3

// Semanas del mes; cada clase se dibuja como una barra que abarca sus días
const semanas = computed(() => {
  const start = startOfMonth(view.value)
  const mondayIndex = (start.getDay() + 6) % 7
  const firstDayToShow = new Date(start)
  firstDayToShow.setDate(start.getDate() - mondayIndex)

  const resultado: Array<{ key: string; days: DiaCalendario[]; segments: Segmento[]; ocultas: Segmento[][] }> = []

  const rangos = (clases.value || []).map((clase) => {
    const ini = parseLocalDate(clase.fechaInicio)
    const finClase = clase.fechaFinalizacion ? parseLocalDate(clase.fechaFinalizacion) : ini
    const startD = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate())
    const endD = new Date(finClase.getFullYear(), finClase.getMonth(), finClase.getDate())
    const totalDias = Math.max(
      1,
      Math.round((endD.getTime() - startD.getTime()) / (1000 * 60 * 60 * 24)) + 1,
    )
    return { clase, startD, endD, isMultiDay: totalDias > 1, totalDias }
  })

  for (let w = 0; w < 6; w++) {
    const days: DiaCalendario[] = []
    for (let i = 0; i < 7; i++) {
      const d = new Date(firstDayToShow)
      d.setDate(firstDayToShow.getDate() + (w * 7 + i))
      days.push({
        date: d,
        otherMonth: d.getMonth() !== view.value.getMonth(),
        isToday: isoDate(d) === isoDate(today),
        isPast: isPastDate(d),
        key: `${isoDate(d)}-${w}-${i}`,
      })
    }

    const inicioSemana = new Date(
      days[0]!.date.getFullYear(),
      days[0]!.date.getMonth(),
      days[0]!.date.getDate(),
      0,
      0,
      0,
    )
    const finSemana = new Date(
      days[6]!.date.getFullYear(),
      days[6]!.date.getMonth(),
      days[6]!.date.getDate(),
      23,
      59,
      59,
    )

    const segments: Segmento[] = []
    rangos.forEach(({ clase, startD, endD, isMultiDay, totalDias }) => {
      if (startD <= finSemana && endD >= inicioSemana) {
        let startCol = 1
        let isStart = true
        if (startD < inicioSemana) {
          startCol = 1
          isStart = false
        } else startCol = ((startD.getDay() + 6) % 7) + 1

        let endCol = 7
        let isEnd = true
        if (endD > finSemana) {
          endCol = 7
          isEnd = false
        } else endCol = ((endD.getDay() + 6) % 7) + 1

        const spanCols = Math.max(1, endCol - startCol + 1)
        segments.push({ clase, startCol, endCol, spanCols, isStart, isEnd, isMultiDay, totalDias, carril: 0 })
      }
    })

    segments.sort((a, b) =>
      b.spanCols !== a.spanCols ? b.spanCols - a.spanCols : a.startCol - b.startCol,
    )

    // Carril de cada clase: el primero libre en todos sus días
    const ocupado: boolean[][] = []
    segments.forEach((seg) => {
      let carril = 0
      while (ocupado[carril]?.slice(seg.startCol, seg.endCol + 1).some(Boolean)) carril++
      ocupado[carril] ??= []
      for (let c = seg.startCol; c <= seg.endCol; c++) ocupado[carril]![c] = true
      seg.carril = carril
    })
    // Clases que no caben, por día (índice 0 = lunes)
    const ocultas: Segmento[][] = Array.from({ length: 7 }, () => [])
    segments
      .filter((seg) => seg.carril >= CARRILES)
      .forEach((seg) => {
        for (let c = seg.startCol; c <= seg.endCol; c++) ocultas[c - 1]!.push(seg)
      })

    resultado.push({
      key: `week-${w}-${isoDate(days[0]!.date)}`,
      days,
      segments: segments.filter((seg) => seg.carril < CARRILES),
      ocultas,
    })
  }

  return resultado
})
</script>

<template>
  <div class="w-full mx-auto font-sans relative">
    <!-- Indicador único de carga: barra superior + esqueleto sobre la cuadrícula -->
    <div v-if="isLoading" class="absolute inset-x-0 bottom-0 top-14 z-50 rounded-xl overflow-hidden" aria-hidden="true">
      <v-skeleton width="100%" height="100%" class="opacity-60" />
    </div>

    <header
      class="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-zinc-900 border border-neutral-200/90 dark:border-zinc-700 shadow-2xs rounded-xl px-4 py-2 mb-2"
    >
      <div class="flex items-center gap-1.5">
        <v-button
          icon="pi pi-chevron-left"
          text
          rounded
          severity="secondary"
          size="small"
          @click="prevMonth"
          aria-label="Mes anterior"
          v-tooltip.top="'Mes anterior'"
        />
        <v-button
          icon="pi pi-calendar"
          label="Hoy"
          text
          size="small"
          severity="secondary"
          @click="goToday"
          v-tooltip.top="'Ir al mes actual'"
        />
        <v-button
          icon="pi pi-chevron-right"
          text
          rounded
          severity="secondary"
          size="small"
          @click="nextMonth"
          aria-label="Mes siguiente"
          v-tooltip.top="'Mes siguiente'"
        />
        <h2
          class="text-lg font-bold capitalize text-[#131c4f] dark:text-zinc-100 tracking-tight ml-2"
        >
          {{ monthTitle }}
        </h2>
      </div>

      <!-- Semáforo de estatus: también es el selector de vista (lo pone ListaClases) -->
      <slot name="selector" />

      <div class="flex items-center gap-2">
        <router-link :to="{ name: 'enlazar-clases' }" v-if="verificarPermiso('Clases.Enlazar')">
          <v-button
            icon="pi pi-link"
            label="Enlazar clases"
            size="small"
            severity="secondary"
            outlined
          />
        </router-link>
        <router-link :to="{ name: 'crear-clase' }" v-if="verificarPermiso('Clases.Crear')">
          <v-button icon="pi pi-plus" label="Crear clase" size="small" />
        </router-link>
      </div>
    </header>

    <div
      class="grid grid-cols-7 text-center border border-neutral-200 dark:border-zinc-700 bg-neutral-50/90 dark:bg-zinc-800/90 rounded-t-xl overflow-hidden"
    >
      <div
        v-for="(d, index) in weekdays"
        :key="d"
        :class="[
          'py-1.5 text-[11px]! font-medium uppercase tracking-wider text-neutral-500 dark:text-zinc-400',
          index >= 5
            ? 'text-neutral-400 dark:text-zinc-500 bg-neutral-100/40 dark:bg-zinc-800/40'
            : '',
        ]"
      >
        {{ d }}
      </div>
    </div>

    <div
      class="border border-neutral-200 dark:border-zinc-700 rounded-b-xl overflow-hidden shadow-2xs divide-y divide-neutral-200 dark:divide-zinc-700"
    >
      <div
        v-for="semana in semanas"
        :key="semana.key"
        class="semana relative flex flex-col bg-white dark:bg-zinc-900 transition-colors"
        :style="{ '--semanas': semanas.length }"
      >
        <!-- Fondo de cada día -->
        <div
          class="grid grid-cols-7 absolute inset-0 pointer-events-none divide-x divide-neutral-200/80 dark:divide-zinc-700"
        >
          <div
            v-for="day in semana.days"
            :key="day.key"
            :class="[
              day.otherMonth ? 'bg-neutral-50/50 dark:bg-zinc-950/60' : 'bg-white dark:bg-zinc-900',
              day.isPast && !day.otherMonth && !day.isToday ? 'bg-neutral-50/30 dark:bg-zinc-950/40' : '',
              day.isToday ? 'bg-[#eef1fc]! dark:bg-[#8ea0f0]/10!' : '',
            ]"
          ></div>
        </div>

        <!-- Número de cada día -->
        <div class="grid grid-cols-7 z-1 pt-0.5 px-1">
          <div
            v-for="day in semana.days"
            :key="day.key"
            class="flex items-center justify-between px-1.5"
          >
            <span
              v-if="day.isToday"
              v-tooltip.top="'Hoy'"
              class="w-6 h-6 rounded-full bg-[#283d98] text-white dark:bg-[#8ea0f0] dark:text-zinc-900 font-bold text-xs! flex items-center justify-center shadow-xs"
            >
              {{ day.date.getDate() }}
            </span>
            <span
              v-else
              :class="[
                'text-xs font-semibold px-1 py-0.5',
                day.otherMonth
                  ? 'text-neutral-400 dark:text-zinc-500'
                  : 'text-neutral-700 dark:text-zinc-300',
              ]"
            >
              {{ day.date.getDate() }}
            </span>
          </div>
        </div>

        <!-- Clases de la semana -->
        <div class="grid grid-cols-7 gap-x-1 gap-y-1.5 z-2 p-1 flex-1 items-start">
          <div
            v-for="seg in semana.segments"
            :key="`${seg.clase.id}-${seg.startCol}-${semana.key}`"
            :style="{ gridColumnStart: seg.startCol, gridColumnEnd: `span ${seg.spanCols}`, gridRowStart: seg.carril + 1 }"
            :class="[
              'group relative rounded-lg border border-l-[3px] bg-white dark:bg-zinc-900 transition-colors duration-150 overflow-hidden text-left',
              [
                estiloEstatus(seg.clase).borderClass,
                seg.isStart ? '' : 'rounded-l-none',
                seg.isEnd ? '' : 'rounded-r-none',
              ],
            ]"
          >
            <div
              :class="[
                'flex items-center justify-between px-2 py-0.5 text-[10px]! font-semibold gap-1',
                estiloEstatus(seg.clase).textoClass,
              ]"
            >
              <div class="flex items-center gap-1.5 truncate">
                <span class="font-mono font-bold text-[10px]!">#{{ seg.clase.id }}</span>
                <span
                  v-if="seg.clase.enlazada"
                  class="inline-flex items-center text-primary-700"
                  v-tooltip.top="
                    `Enlazada (Padre #${seg.clase.padres?.[0]?.padreId || seg.clase.id})`
                  "
                >
                  <i class="pi pi-link text-[9px]"></i>
                </span>
                <span
                  v-if="seg.isMultiDay"
                  class="text-[9px]! font-normal opacity-90 hidden sm:inline"
                >
                  ({{ seg.totalDias }} días: {{ fechaCorta(seg.clase.fechaInicio) }} -
                  {{ fechaCorta(seg.clase.fechaFinalizacion) }})
                </span>
              </div>
              <div class="flex items-center gap-1 font-normal opacity-90 shrink-0">
                <i class="pi pi-clock text-[9px]!"></i>
                <span class="text-[10px]!">{{ seg.clase.horaInicio }} - {{ seg.clase.horaFinalizacion }}</span>
              </div>
            </div>
            <div class="p-0.5">
              <v-splitbutton
                fluid
                dropdownIcon="pi pi-ellipsis-v"
                :model="menuItems(seg.clase)"
                :label="seg.clase.curso?.nombre || 'Clase'"
                :severity="estiloEstatus(seg.clase).severity"
                size="small"
                class="w-full custom-splitbutton"
                @click="verDetalle(seg.clase.id)"
                v-tooltip.top="
                  `${seg.clase.curso?.nombre || 'Clase'} (${seg.clase.horaInicio} - ${seg.clase.horaFinalizacion})`
                "
              />
            </div>
          </div>
          <template v-for="(lista, i) in semana.ocultas" :key="`mas-${semana.key}-${i}`">
            <button
              v-if="lista.length"
              type="button"
              class="justify-self-start px-1.5 text-xs! font-medium text-[#283d98] dark:text-[#8ea0f0] hover:underline cursor-pointer"
              :style="{ gridColumnStart: i + 1, gridRowStart: CARRILES + 1 }"
              @click="abrirMas($event, lista)"
            >
              +{{ lista.length }} más
            </button>
          </template>
        </div>
      </div>
    </div>

    <v-popover ref="panelMas">
      <ul class="list-none p-0 m-0 w-72 divide-y divide-neutral-200 dark:divide-zinc-700">
        <li
          v-for="seg in listaMas"
          :key="seg.clase.id"
          class="flex items-center gap-2 py-2 cursor-pointer group"
          role="button"
          tabindex="0"
          @click="verDetalle(seg.clase.id)"
          @keydown.enter="verDetalle(seg.clase.id)"
        >
          <span class="w-1 self-stretch rounded-full border-l-[3px]" :class="estiloEstatus(seg.clase).borderClass" aria-hidden="true"></span>
          <div class="min-w-0 flex-1">
            <div class="text-sm! font-medium truncate group-hover:text-[#283d98] dark:group-hover:text-[#8ea0f0]">
              {{ seg.clase.curso?.nombre || 'Clase' }}
            </div>
            <div class="text-xs! text-neutral-500 dark:text-zinc-400">
              #{{ seg.clase.id }} · {{ seg.clase.horaInicio }} - {{ seg.clase.horaFinalizacion }} · {{ estiloEstatus(seg.clase).label }}
            </div>
          </div>
        </li>
      </ul>
    </v-popover>
  </div>
</template>

<style scoped>
/* Revisión te5t (Javier, 22-dic-2026): el mes completo cabe en la pantalla. Cada semana toma su parte de la
   altura disponible (5 o 6 semanas) y solo crece si ese día tiene más clases de las que caben. */
.semana {
  min-height: max(56px, calc((100vh - 24rem) / var(--semanas, 6)));
}

:deep(.custom-splitbutton) {
  width: 100%;
}

:deep(.custom-splitbutton .p-splitbutton-button) {
  padding: 0.15rem 0.45rem;
  font-size: 0.75rem;
  font-weight: 500;
  justify-content: flex-start;
  text-align: left;
  overflow: hidden;
}

:deep(.custom-splitbutton .p-splitbutton-button .p-button-label) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:deep(.custom-splitbutton .p-splitbutton-dropdown) {
  padding: 0.15rem 0.35rem;
}
</style>
