<script setup lang="ts">
// "¿Primera vez aquí?" (Javier, 27-dic-2026): si la pantalla tiene un tutorial que la persona aún no
// ve y no le es obligatorio, un aviso discreto le ofrece el video. "No volver a mostrar" lo quita de
// esa pantalla en este navegador. Los obligatorios no lo necesitan: el portal ya lleva al video.
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQuery } from '@tanstack/vue-query'
import { getMisTutoriales } from '../services/tutoriales'

const props = defineProps<{ activo: boolean }>()
const route = useRoute()
const router = useRouter()
const { data } = useQuery({
  queryKey: ['misTutoriales'],
  queryFn: getMisTutoriales,
  enabled: computed(() => props.activo),
  staleTime: 5 * 60_000,
  retry: false,
})

const CLAVE = 'tutorial-ayuda-oculta'
const ocultos = ref<number[]>(JSON.parse(localStorage.getItem(CLAVE) || '[]'))
const modulo = (permiso: unknown) => (typeof permiso === 'string' ? permiso.split('.')[0] : '')
const minSeg = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

const video = computed(() => {
  const d = data.value
  const m = modulo(route.meta.ruta_permitida)
  if (!d?.estado.vigentes || !m || route.name === 'tutoriales') return null
  return (
    d.videos.find(
      (v) =>
        !v.completado &&
        !v.pendiente &&
        v.permisoRequerido &&
        modulo(v.permisoRequerido) === m &&
        !ocultos.value.includes(v.id),
    ) ?? null
  )
})
const ver = () =>
  video.value && router.push({ path: '/tutoriales', query: { video: String(video.value.id) } })
const ocultar = () => {
  if (!video.value) return
  ocultos.value = [...ocultos.value, video.value.id]
  localStorage.setItem(CLAVE, JSON.stringify(ocultos.value))
}
</script>

<template>
  <Transition name="ayuda">
    <aside
      v-if="video"
      class="fixed bottom-5 right-5 z-40 w-80 max-w-[calc(100vw-2.5rem)] bg-white dark:bg-zinc-800 rounded-xl shadow-lg ring-1 ring-black/5 dark:ring-white/10 p-4"
      role="status"
    >
      <div class="flex items-start gap-3">
        <span
          class="w-9 h-9 shrink-0 rounded-full bg-[#283d98]/10 dark:bg-[#8ea0f0]/15 text-[#283d98] dark:text-[#8ea0f0] flex items-center justify-center"
          aria-hidden="true"
          ><i class="pi pi-play-circle"></i
        ></span>
        <div class="min-w-0 flex-1">
          <p class="m-0 text-sm! font-semibold text-neutral-800 dark:text-zinc-100">
            ¿Primera vez aquí?
          </p>
          <p class="m-0 mt-0.5 text-xs! text-neutral-500 dark:text-zinc-400">
            El video «{{ video.titulo }}» ({{ minSeg(video.duracionSeg) }}) te explica esta
            pantalla.
          </p>
          <div class="flex items-center gap-2 mt-3">
            <v-button icon="pi pi-play" label="Ver tutorial" size="small" @click="ver" />
            <v-button
              label="No volver a mostrar"
              size="small"
              text
              severity="secondary"
              @click="ocultar"
            />
          </div>
        </div>
      </div>
    </aside>
  </Transition>
</template>

<style scoped>
.ayuda-enter-active,
.ayuda-leave-active {
  transition:
    opacity 0.25s ease,
    transform 0.25s ease;
}
.ayuda-enter-from,
.ayuda-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
@media (prefers-reduced-motion: reduce) {
  .ayuda-enter-active,
  .ayuda-leave-active {
    transition: none;
  }
}
</style>
