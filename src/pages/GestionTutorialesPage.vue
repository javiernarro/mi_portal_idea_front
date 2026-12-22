<script setup lang="ts">
// Gestión > Tutoriales (permiso Tutoriales.Administrar, Javier 22-dic-2026).
// Pestañas con el mismo estilo que Capacitación > Capacitaciones.
import { ref } from 'vue'
import NavBar from '@/layout/NavBar.vue'
import GestorVideos from '@/components/tutoriales/components/GestorVideos.vue'
import ConfiguracionTutoriales from '@/components/tutoriales/components/ConfiguracionTutoriales.vue'
import OpinionesTutoriales from '@/components/tutoriales/components/OpinionesTutoriales.vue'

const pestanas = [
  { id: 'videos', texto: 'Videos y preguntas' },
  { id: 'activacion', texto: 'Activación y exentos' },
  { id: 'opiniones', texto: 'Opiniones y dudas' },
] as const
const activa = ref<(typeof pestanas)[number]['id']>('videos')
</script>

<template>
  <NavBar titulo="Tutoriales" />

  <nav
    class="inline-flex flex-wrap gap-1 bg-white dark:bg-zinc-800 rounded-full p-1 mb-3 shadow-2xs"
    role="tablist"
    aria-label="Secciones de tutoriales"
  >
    <button
      v-for="p in pestanas"
      :key="p.id"
      type="button"
      role="tab"
      :aria-selected="activa === p.id"
      class="flex items-center gap-2 rounded-full px-4 py-1.5 text-sm! transition-colors duration-200 cursor-pointer"
      :class="
        activa === p.id
          ? 'bg-[#283d98] text-white dark:bg-[#8ea0f0] dark:text-zinc-900'
          : 'text-neutral-700 hover:bg-neutral-100 dark:text-zinc-200 dark:hover:bg-zinc-700'
      "
      @click="activa = p.id"
    >
      {{ p.texto }}
    </button>
  </nav>

  <v-card>
    <template #title></template>
    <template #content>
      <GestorVideos v-if="activa === 'videos'" />
      <ConfiguracionTutoriales v-else-if="activa === 'activacion'" />
      <OpinionesTutoriales v-else />
    </template>
  </v-card>
</template>

<style scoped></style>
