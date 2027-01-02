<script setup lang="ts">
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  AVISO_MISMA_PAGINA,
  getNotificaciones,
  getPendientes,
  marcarLeidas,
  type INotificacion,
} from './servicios'
import { verificarPermiso } from '@/guards/verificarPermiso'
import { fechaNotificacion } from './fechaNotificacion'
import { agruparNotificaciones, tonoNotificacion, type Tono } from './agruparNotificaciones'

// Bandeja de notificaciones: sin número, solo un punto rojo cuando hay algo sin leer.
const router = useRouter()
const panel = ref()
const pendientes = ref(false)
const lista = ref<INotificacion[]>([])
const cargando = ref(false)
let reloj: ReturnType<typeof setInterval> | undefined

const revisar = async () => {
  pendientes.value = await getPendientes().catch(() => false)
}

onMounted(() => {
  revisar()
  reloj = setInterval(revisar, 60_000)
})
onBeforeUnmount(() => clearInterval(reloj))

const abrir = async (e: Event) => {
  panel.value.toggle(e)
  filtro.value = 'todas'
  cargando.value = true
  lista.value = (await getNotificaciones().catch(() => [])) ?? []
  cargando.value = false
  if (pendientes.value) {
    await marcarLeidas().catch(() => null)
    // Los avisos fijos no se apagan al leerlos: el punto sigue mientras haya alguno
    pendientes.value = lista.value.some((n) => n.fija)
  }
}

const bloques = computed(() => agruparNotificaciones(lista.value))

// Refresco de la campana (Javier, 2-ene-2027): filtros por sección arriba para no bajar por toda la lista,
// y en "Todas" cada sección muestra solo sus primeros avisos.
const POR_SECCION = 4
const filtro = ref<string>('todas')
const visibles = computed(() =>
  filtro.value === 'todas'
    ? bloques.value.map((b) => ({ ...b, mostrar: b.items.slice(0, POR_SECCION), resto: Math.max(0, b.items.length - POR_SECCION) }))
    : bloques.value.filter((b) => b.clave === filtro.value).map((b) => ({ ...b, mostrar: b.items, resto: 0 })),
)
const elegir = (clave: string) => {
  filtro.value = clave
}

// Ícono y color por tono: los mismos semáforos que ya usa el portal (azul de marca, verde, ámbar, rojo)
const ESTILO: Record<Tono, { icono: string; clase: string }> = {
  accion: { icono: 'pi pi-clock', clase: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300' },
  exito: { icono: 'pi pi-check', clase: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300' },
  alerta: { icono: 'pi pi-exclamation-circle', clase: 'bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-300' },
  info: { icono: 'pi pi-info', clase: 'bg-[#283d98]/8 text-[#283d98] dark:bg-[#8ea0f0]/15 dark:text-[#8ea0f0]' },
}
const estilo = (n: INotificacion) => ESTILO[tonoNotificacion(n, pideAccion(n))]

// Avisos guardados antes de que tuvieran sección: se llevan a la sección de su tipo
const ENLACE_POR_TIPO: Record<string, string> = { cursos: '/lista-clases', seguridad: '/empleados' }

/** A dónde lleva la notificación, solo si el perfil puede ver esa sección (si no, queda como mensaje). */
const destino = (n: INotificacion) => {
  const enlace = n.enlace ?? ENLACE_POR_TIPO[n.tipo.split('.')[0]!]
  if (!enlace) return null
  const ruta = router.resolve(enlace)
  if (!ruta.matched.length || ruta.matched.some((r) => r.path.includes(':pathMatch'))) return null
  const permitida = ruta.matched.every(
    (r) => !r.meta.ruta_permitida || verificarPermiso(r.meta.ruta_permitida as string),
  )
  return permitida ? enlace : null
}

const ir = (n: INotificacion) => {
  panel.value.hide()
  const enlace = destino(n)
  if (!enlace) return
  // Si ya se está en esa misma dirección, la página no cambia: se le avisa para que vuelva a aplicar el aviso
  if (router.resolve(enlace).fullPath === router.currentRoute.value.fullPath)
    window.dispatchEvent(new CustomEvent(AVISO_MISMA_PAGINA, { detail: enlace }))
  else router.push(enlace)
}

// "hace 2 horas" en la última semana; antes, la fecha ("12-sep-2026")
const hace = (f: string) => fechaNotificacion(f)

// Javier (27-dic-2026): "Pendiente" solo cuando la persona tiene algo que hacer. El aviso de una capacitación
// nueva es informativo para quien no puede inscribir personal (CONSULTA, técnico): ese va al calendario.
const pideAccion = (n: INotificacion) =>
  !!n.fija &&
  !(['cursos.lugares', 'cursos.pocos'].includes(n.tipo) && !n.enlace?.startsWith('/lista-alumnos'))
</script>

<template>
  <button
    type="button"
    class="relative flex items-center justify-center h-10 px-1.5 rounded-full cursor-pointer text-[#283d9a] dark:text-[#8ea0f0] hover:bg-neutral-100 dark:hover:bg-zinc-800 transition-colors"
    :aria-label="pendientes ? 'Notificaciones (hay nuevas)' : 'Notificaciones'"
    @click="abrir"
  >
    <!-- Ícono de notificaciones: logo de Mi Portal IDEA (en modo obscuro, en el azul claro del portal) -->
    <img src="/iconos/notificaciones.svg" alt="" class="h-7 w-auto dark:hidden" />
    <img src="/iconos/notificaciones-obscuro.svg" alt="" class="h-7 w-auto hidden dark:block" />
    <span
      v-if="pendientes"
      class="absolute top-0.5 right-0 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-white dark:ring-zinc-900 animate-pulse"
    ></span>
  </button>

  <v-popover ref="panel">
    <div class="w-[380px] max-w-[88vw] flex flex-col">
      <div class="font-semibold text-neutral-800 dark:text-zinc-100 pb-2">Notificaciones</div>
      <EsqueletoTabla v-if="cargando" :renglones="3" />
      <div v-else-if="!lista.length" class="text-sm text-neutral-500 dark:text-zinc-400 py-4 text-center">
        No tienes notificaciones.
      </div>
      <template v-else>
        <!-- Filtros por sección, con cuántos avisos tiene cada una -->
        <div class="flex flex-wrap gap-1.5 pb-2 border-b border-neutral-200 dark:border-zinc-700" role="tablist" aria-label="Secciones">
          <button
            v-for="c in [{ clave: 'todas', titulo: 'Todas', icono: 'pi pi-list', total: lista.length }, ...bloques.map((b) => ({ clave: b.clave, titulo: b.titulo, icono: b.icono, total: b.items.length }))]"
            :key="c.clave"
            type="button"
            role="tab"
            :aria-selected="filtro === c.clave"
            class="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs! cursor-pointer border transition-colors duration-150"
            :class="
              filtro === c.clave
                ? 'bg-[#283d98] border-[#283d98] text-white dark:bg-[#8ea0f0] dark:border-[#8ea0f0] dark:text-zinc-900'
                : 'border-neutral-200 text-neutral-600 hover:bg-neutral-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
            "
            @click="elegir(c.clave)"
          >
            <i :class="c.icono" class="text-[11px]!" />
            <span>{{ c.titulo }}</span>
            <span class="tabular-nums opacity-75">{{ c.total }}</span>
          </button>
        </div>
        <div class="flex flex-col max-h-[420px] overflow-y-auto -mx-2 pt-1">
          <template v-for="b in visibles" :key="b.clave">
            <div
              class="sticky top-0 z-10 flex items-center gap-2 px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-[#283d9a] dark:text-[#8ea0f0] bg-white dark:bg-zinc-900"
            >
              <i :class="b.icono" />
              <span>{{ b.titulo }}</span>
            </div>
            <button
              v-for="n in b.mostrar"
              :key="n.id"
              type="button"
              :class="[
                'text-left mx-1 mb-1 px-2 py-2 rounded-lg border border-neutral-100 dark:border-zinc-800 hover:bg-neutral-50 dark:hover:bg-zinc-800 flex gap-2.5 transition-colors duration-150',
                destino(n) ? 'cursor-pointer' : 'cursor-default',
              ]"
              @click="ir(n)"
            >
              <span class="relative shrink-0 w-8 h-8 rounded-lg flex items-center justify-center" :class="estilo(n).clase">
                <i :class="estilo(n).icono" class="text-sm!" />
                <span
                  v-if="n.fija || !n.leidaEn"
                  class="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-zinc-900"
                  aria-label="Sin leer"
                ></span>
              </span>
              <span class="flex flex-col min-w-0 flex-1">
                <span class="flex items-start gap-2">
                  <span class="text-sm font-semibold text-neutral-800 dark:text-zinc-100 flex-1">{{ n.titulo }}</span>
                  <v-tag v-if="pideAccion(n)" value="Pendiente" severity="warn" class="text-xs shrink-0" />
                  <span v-else-if="!n.fija" class="text-[11px]! text-neutral-400 dark:text-zinc-500 whitespace-nowrap shrink-0 pt-0.5">{{
                    hace(n.createdAt)
                  }}</span>
                </span>
                <span class="text-[13px]! leading-snug text-neutral-600 dark:text-zinc-300">{{ n.mensaje }}</span>
              </span>
            </button>
            <button
              v-if="b.resto"
              type="button"
              class="mx-1 mb-2 px-2 py-1 text-xs! font-medium text-left text-[#283d98] dark:text-[#8ea0f0] hover:underline cursor-pointer"
              @click="elegir(b.clave)"
            >
              Ver {{ b.resto }} más de {{ b.titulo.toLowerCase() }}
            </button>
          </template>
        </div>
      </template>
    </div>
  </v-popover>
</template>
