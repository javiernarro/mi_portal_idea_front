<script setup lang="ts">
// Inicio con tablero (Javier, 22-dic-2026). Gráficas hechas solo con HTML y CSS (sin librerías nuevas).
// Con el permiso "Inicio.Tablero" se ven las cifras del portal; sin él, solo los datos de la propia persona.
import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import NavBar from '@/layout/NavBar.vue'
import { leerSesion } from '@/helper/sesionLocal'
import { verificarPermiso } from '@/guards/verificarPermiso'
import TarjetaInicio from '@/components/inicio/components/TarjetaInicio.vue'
import ListaProximas from '@/components/inicio/components/ListaProximas.vue'
import AvisosInicio from '@/components/inicio/components/AvisosInicio.vue'
import ListaRecibidas from '@/components/inicio/components/ListaRecibidas.vue'
import EfectoTemporada from '@/components/inicio/components/EfectoTemporada.vue'
import { getMisDatos, getTablero } from '@/components/inicio/services/inicio'
import TarjetaCotizaciones from '@/components/cotizacion/components/TarjetaCotizaciones.vue'

const conTablero = verificarPermiso('Inicio.Tablero')
// Tarjeta de cotizaciones solo para quien cotiza (Javier y Felipe)
const conCotizaciones = verificarPermiso('Cotizaciones.Ver')

const { data: tablero, isLoading: cargandoTablero, isError: falloTablero } = useQuery({
  queryKey: ['inicioTablero'],
  queryFn: getTablero,
  enabled: conTablero,
})
const { data: mios, isLoading: cargandoMios, isError: falloMios } = useQuery({
  queryKey: ['inicioMisDatos'],
  queryFn: getMisDatos,
  enabled: !conTablero,
})
const cargando = computed(() => (conTablero ? cargandoTablero.value : cargandoMios.value))
const fallo = computed(() => (conTablero ? falloTablero.value : falloMios.value))

// "LUIS JAVIER" -> "Luis Javier"
const nombrePropio = (t: string) => t.toLowerCase().replace(/(^|\s)\S/g, (l) => l.toUpperCase())
const nombre = computed(() => {
  const d = leerSesion()?.data
  return nombrePropio([d?.primerNombre, d?.segundoNombre].filter(Boolean).join(' ').trim())
})
const hoy = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

const num = (n?: number | null) => (n ?? 0).toLocaleString('es-MX')
const pct = (n?: number | null) => (n ?? 0).toLocaleString('es-MX', { maximumFractionDigits: 1 })

const indicadores = computed(() => {
  const t = tablero.value
  if (!t) return []
  const i = t.indicadores
  return [
    { titulo: 'Personas capacitadas', valor: num(i.personas), nota: i.desde ? `desde ${i.desde}` : '' },
    { titulo: 'Participaciones', valor: num(i.participaciones), nota: `${num(i.clases)} capacitaciones impartidas` },
    { titulo: 'Acreditación', valor: `${pct(i.acreditacion)} %`, nota: `${num(i.acreditadas)} participaciones acreditadas` },
    { titulo: 'Horas-hombre', valor: num(i.horasHombre), nota: `${num(i.horasHombreAnio)} en ${t.anio}` },
  ]
})

const misIndicadores = computed(() => {
  const m = mios.value
  if (!m) return []
  return [
    { titulo: 'Mis capacitaciones', valor: num(m.cursos), nota: 'terminadas' },
    { titulo: 'Acreditadas', valor: num(m.acreditadas), nota: 'con constancia' },
    { titulo: 'Mis horas', valor: num(m.horas), nota: 'de capacitación acreditada' },
  ]
})

// Refero (Javier, 23-dic-2026): escala con tres líneas guía (0, mitad y tope redondeado); la cifra sale solo en el globo.
const escalaAnio = computed(() => {
  const max = Math.max(1, ...(tablero.value?.participacionesPorAnio ?? []).map((f) => f.total))
  const mag = Math.pow(10, Math.floor(Math.log10(max)))
  const tope = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * mag).find((v) => v >= max) ?? max
  const paso = tope / 2
  return { paso, tope }
})
const barrasAnio = computed(() => {
  const filas = tablero.value?.participacionesPorAnio ?? []
  const tope = escalaAnio.value.tope
  return filas.map((f) => ({ ...f, alto: Math.max(1.5, (f.total / tope) * 100), actual: f.anio === tablero.value?.anio }))
})

const relativo = <T,>(filas: T[], valor: (f: T) => number) => {
  const max = Math.max(1, ...filas.map(valor))
  return filas.map((f) => ({ fila: f, ancho: Math.max(3, Math.round((valor(f) / max) * 100)) }))
}
const cursosAnio = computed(() => relativo(tablero.value?.topCursos ?? [], (f) => f.clases))
const sucursales = computed(() => relativo(tablero.value?.porSucursal ?? [], (f) => f.personas))

// Dona de calificación en tres partes (mismos colores del semáforo de Capacitaciones): radio 40
const CIRCULO = 2 * Math.PI * 40
const calificacion = computed(() => tablero.value?.calificacion)
const partesDona = computed(() => {
  const c = calificacion.value
  if (!c) return []
  const total = Math.max(1, c.acreditadas + c.porCalificar + c.noAcreditadas)
  const filas = [
    { clave: 'acreditadas', etiqueta: 'Acreditadas', valor: c.acreditadas, clase: 'stroke-[#283d98] dark:stroke-[#8ea0f0]', punto: 'bg-[#283d98] dark:bg-[#8ea0f0]' },
    { clave: 'porCalificar', etiqueta: 'Por calificar', valor: c.porCalificar, clase: 'stroke-purple-500 dark:stroke-purple-400', punto: 'bg-purple-500 dark:bg-purple-400' },
    { clave: 'noAcreditadas', etiqueta: 'No acreditadas', valor: c.noAcreditadas, clase: 'stroke-orange-500 dark:stroke-orange-400', punto: 'bg-orange-500 dark:bg-orange-400' },
  ]
  let inicio = 0
  return filas.map((f) => {
    const largo = (f.valor / total) * CIRCULO
    const parte = { ...f, trazo: `${largo} ${CIRCULO - largo}`, desfase: -inicio }
    inicio += largo
    return parte
  })
})
</script>

<template>
  <NavBar titulo="Inicio" />

  <div class="tablero-inicio flex flex-col gap-3" :class="{ ajustar: conTablero }">
    <!-- Bienvenida con el logo IDEA de marca de agua -->
    <section
      class="banner-inicio mov-entrada relative overflow-hidden rounded-xl bg-[#283d98] text-white px-7 py-5 shadow-2xs shrink-0"
      aria-label="Bienvenida"
    >
      <img
        src="/logo-idea-blanco.svg"
        alt=""
        aria-hidden="true"
        class="absolute -right-6 top-1/2 -translate-y-1/2 h-[150%] max-w-none opacity-[0.12] pointer-events-none select-none hidden sm:block"
      />
      <EfectoTemporada />
      <h1 class="relative z-[2] text-3xl! font-bold! m-0! text-white!">
        Bienvenido<span v-if="nombre" class="text-3xl! font-bold">, {{ nombre }}</span>
      </h1>
      <p class="relative z-[2] m-0 mt-1 text-white/85 first-letter:uppercase">Centro de Entrenamiento Komatsu · {{ hoy }}</p>
    </section>

    <p v-if="fallo" class="m-0 text-sm! text-neutral-600 dark:text-zinc-300 bg-white dark:bg-zinc-800 rounded-xl px-5 py-4">
      No se pudieron cargar las cifras de Inicio. Intenta de nuevo en unos minutos.
    </p>

    <!-- Indicadores -->
    <div v-else-if="cargando" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 shrink-0">
      <div v-for="i in 4" :key="i" class="bg-white dark:bg-zinc-800 rounded-xl p-5">
        <v-skeleton width="50%" height="0.8rem" class="mb-3" />
        <v-skeleton width="40%" height="2rem" class="mb-2" />
        <v-skeleton width="70%" height="0.8rem" />
      </div>
    </div>
    <div
      v-else
      class="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0"
      :class="conTablero ? 'xl:grid-cols-4' : 'xl:grid-cols-3'"
    >
      <TarjetaInicio v-for="(k, i) in conTablero ? indicadores : misIndicadores" :key="k.titulo" :titulo="k.titulo" :orden="i + 1">
        <div class="kpi-valor text-4xl! font-bold tracking-tight text-[#283d98] dark:text-[#8ea0f0] leading-tight tabular-nums">{{ k.valor }}</div>
        <div class="text-xs! text-neutral-500 dark:text-zinc-400 mt-1">{{ k.nota }}</div>
      </TarjetaInicio>
    </div>

    <!-- Con tablero -->
    <template v-if="conTablero && tablero">
      <div class="fila-media grid grid-cols-1 xl:grid-cols-[1.6fr_1fr_1fr] gap-3">
        <TarjetaInicio titulo="Participaciones por año" :orden="2" class="sin-recorte">
          <div class="grafica-anios relative flex h-48 pt-3">
            <!-- Escala: tres líneas guía finas -->
            <div class="relative w-9 shrink-0" aria-hidden="true">
              <span
                v-for="v in [escalaAnio.tope, escalaAnio.paso, 0]"
                :key="v"
                class="absolute right-2 -translate-y-1/2 text-[10px]! text-neutral-400 dark:text-zinc-500 tabular-nums"
                :style="{ bottom: `calc(${(v / escalaAnio.tope) * 100}% - 0.5rem)` }"
                >{{ num(v) }}</span
              >
            </div>
            <div class="relative flex-1 min-w-0">
              <div
                v-for="v in [escalaAnio.tope, escalaAnio.paso, 0]"
                :key="v"
                class="absolute inset-x-0 border-t border-neutral-200 dark:border-zinc-700"
                :style="{ bottom: `${(v / escalaAnio.tope) * 100}%` }"
                aria-hidden="true"
              ></div>
              <div class="barras relative h-full flex items-end gap-1.5 sm:gap-2.5" role="list">
                <div
                  v-for="b in barrasAnio"
                  :key="b.anio"
                  class="group relative flex-1 h-full flex flex-col justify-end items-center min-w-0"
                  role="listitem"
                  :aria-label="`${b.anio}: ${num(b.total)} participaciones`"
                >
                  <div
                    class="barra mov-crecer-alto relative w-full max-w-10 rounded-t-md transition-opacity duration-150"
                    :class="b.actual ? 'bg-[#283d98]/45 dark:bg-[#8ea0f0]/45' : 'bg-[#283d98] dark:bg-[#8ea0f0]'"
                    :style="{ height: `${b.alto}%` }"
                  >
                    <!-- Globo solo con CSS: aparece junto a la barra mientras el puntero está encima y nunca se queda pegado -->
                    <span
                      class="globo pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 whitespace-nowrap rounded-md bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-900 text-[11px]! px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-10"
                      >{{ num(b.total) }} participaciones{{ b.actual ? ' (año en curso)' : '' }}</span
                    >
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="flex gap-1.5 sm:gap-2.5 mt-1.5 shrink-0 pl-9">
            <span
              v-for="b in barrasAnio"
              :key="b.anio"
              class="flex-1 text-center text-[10px]! text-neutral-500 dark:text-zinc-400 tabular-nums"
              >{{ b.anio }}</span
            >
          </div>
        </TarjetaInicio>

        <TarjetaInicio titulo="Próximas capacitaciones" :orden="3">
          <ListaProximas :clases="tablero.proximas" vacio="No hay capacitaciones programadas por ahora." />
        </TarjetaInicio>

        <AvisosInicio :orden="4" />
      </div>

      <div class="fila-baja grid grid-cols-1 gap-3 shrink-0" :class="conCotizaciones ? 'lg:grid-cols-2 xl:grid-cols-4' : 'lg:grid-cols-3'">
        <TarjetaInicio :titulo="`Cursos más impartidos ${tablero.anio}`" :orden="3">
          <p v-if="!cursosAnio.length" class="text-sm! text-neutral-500 dark:text-zinc-400 m-0">Sin capacitaciones este año.</p>
          <div v-for="c in cursosAnio" :key="c.fila.curso" class="flex items-center gap-3 mb-1 last:mb-0">
            <div class="relative flex-1 min-w-0 h-6 flex items-center">
              <div
                class="mov-crecer-ancho absolute inset-y-0 left-0 rounded-md bg-[#283d98]/10 dark:bg-[#8ea0f0]/18"
                :style="{ width: `${c.ancho}%` }"
                aria-hidden="true"
              ></div>
              <span class="relative px-2 text-xs! text-neutral-700 dark:text-zinc-200 truncate" :title="c.fila.curso">{{ c.fila.curso }}</span>
            </div>
            <span class="w-8 text-right text-xs! font-semibold tabular-nums text-neutral-700 dark:text-zinc-200 shrink-0">{{ c.fila.clases }}</span>
          </div>
        </TarjetaInicio>

        <TarjetaInicio titulo="Personal activo por sucursal" :orden="4">
          <div v-for="s in sucursales" :key="s.fila.sucursal" class="flex items-center gap-3 mb-1 last:mb-0">
            <div class="relative flex-1 min-w-0 h-6 flex items-center">
              <div
                class="mov-crecer-ancho absolute inset-y-0 left-0 rounded-md bg-[#283d98]/10 dark:bg-[#8ea0f0]/18"
                :style="{ width: `${s.ancho}%` }"
                aria-hidden="true"
              ></div>
              <span class="relative px-2 text-xs! text-neutral-700 dark:text-zinc-200 truncate" :title="s.fila.sucursal">{{ s.fila.sucursal }}</span>
            </div>
            <span class="w-8 text-right text-xs! font-semibold tabular-nums text-neutral-700 dark:text-zinc-200 shrink-0">{{ num(s.fila.personas) }}</span>
          </div>
        </TarjetaInicio>

        <TarjetaInicio :titulo="`Calificación ${tablero.anio}`" :orden="4">
          <div class="flex items-center gap-5">
            <svg viewBox="0 0 100 100" class="dona w-24 h-24 shrink-0 -rotate-90" role="img" :aria-label="`${pct(calificacion?.porcentaje)} % acreditadas`">
              <circle cx="50" cy="50" r="40" fill="none" stroke-width="12" class="stroke-neutral-200 dark:stroke-zinc-700" />
              <circle
                v-for="p in partesDona"
                :key="p.clave"
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke-width="12"
                :class="p.clase"
                class="transition-[stroke-dasharray] duration-300"
                :stroke-dasharray="p.trazo"
                :stroke-dashoffset="p.desfase"
              />
              <text
                x="50"
                y="50"
                text-anchor="middle"
                dominant-baseline="central"
                transform="rotate(90 50 50)"
                class="fill-[#283d98] dark:fill-[#8ea0f0] font-bold"
                :style="{ fontSize: '18px' }"
              >
                {{ Math.round(calificacion?.porcentaje ?? 0) }}%
              </text>
            </svg>
            <div class="flex-1 min-w-0">
              <div v-for="p in partesDona" :key="p.clave" class="flex items-center gap-2 text-sm! text-neutral-700 dark:text-zinc-200 leading-6">
                <span class="w-2 h-2 rounded-full shrink-0" :class="p.punto" aria-hidden="true"></span>
                <span class="flex-1 truncate">{{ p.etiqueta }}</span>
                <span class="font-semibold tabular-nums">{{ num(p.valor) }}</span>
              </div>
              <p class="m-0 mt-1 text-xs! text-neutral-500 dark:text-zinc-400">
                De {{ num(calificacion?.total) }} participaciones {{ tablero.anio }} · aprobatoria 80
              </p>
            </div>
          </div>
        </TarjetaInicio>

        <TarjetaCotizaciones v-if="conCotizaciones" :orden="4" />
      </div>
    </template>

    <!-- Sin tablero (Técnico y Cliente): sus próximas capacitaciones y los avisos.
         Javier (2-ene-2027): CLIENTE y otras empresas no ven avisos internos; ven sus capacitaciones recibidas. -->
    <div v-else-if="!conTablero && mios" class="grid grid-cols-1 lg:grid-cols-2 gap-3">
      <TarjetaInicio titulo="Mis próximas capacitaciones" :orden="2">
        <ListaProximas :clases="mios.proximas" vacio="No tienes capacitaciones programadas." />
      </TarjetaInicio>
      <AvisosInicio v-if="mios.veAvisos !== false" :orden="3" />
      <TarjetaInicio v-else titulo="Mis capacitaciones recibidas" :orden="3">
        <ListaRecibidas :clases="mios.recibidas ?? []" />
      </TarjetaInicio>
    </div>
  </div>
</template>

<style scoped>
/* Refero: al pasar el puntero, la barra señalada se resalta y las demás se atenúan */
.barras:hover .barra {
  opacity: 0.35;
}
.barras .group:hover .barra {
  opacity: 1;
}

/* Revisión te5t (Javier, 22-dic-2026): en computadoras el tablero se ajusta a la altura de la pantalla para que
   el pie de página se vea sin bajar. La fila central toma el espacio que sobra; si no cabe todo, las listas
   se recorren por dentro. En pantallas bajas o celulares se ve en columna, como antes. */
@media (min-width: 1280px) and (min-height: 600px) {
  .tablero-inicio.ajustar {
    height: calc(100vh - 10rem);
  }
  .ajustar .fila-media {
    flex: 1 1 0;
    min-height: 0;
  }
  .ajustar .fila-media > :deep(section) {
    min-height: 0;
  }
  .ajustar .fila-media > :deep(section:not(.sin-recorte) .tarjeta-cuerpo) {
    overflow-y: auto;
  }
  .ajustar .grafica-anios {
    height: auto;
    flex: 1 1 0;
    min-height: 0;
  }
}
/* Punto 18 (Javier, 23-dic-2026): laptops de 1366x768 y 1920x1080 al 125 % (alto útil de 600 a 820 px).
   Se compactan bienvenida, indicadores y la fila de abajo para que todo quepa con el pie de página. */
@media (min-width: 1280px) and (min-height: 600px) and (max-height: 820px) {
  .ajustar .banner-inicio {
    padding-top: 0.75rem;
    padding-bottom: 0.75rem;
  }
  .ajustar .banner-inicio h1,
  .ajustar .banner-inicio h1 span {
    font-size: 1.5rem !important;
  }
  .ajustar :deep(.kpi-valor) {
    font-size: 1.875rem !important;
  }
  .ajustar .fila-baja {
    height: 9.5rem;
  }
  .ajustar .fila-baja > :deep(section) {
    min-height: 0;
  }
  .ajustar .fila-baja > :deep(section .tarjeta-cuerpo) {
    overflow-y: auto;
  }
  .ajustar .dona {
    width: 5rem;
    height: 5rem;
  }
}
</style>
