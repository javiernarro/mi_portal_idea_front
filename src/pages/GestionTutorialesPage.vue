<script setup lang="ts">
// Gestión > Tutoriales (permiso Tutoriales.Administrar, Javier 22-dic-2026)
import { ref } from 'vue'
import NavBar from '@/layout/NavBar.vue'
import GestorVideos from '@/components/tutoriales/components/GestorVideos.vue'
import ConfiguracionTutoriales from '@/components/tutoriales/components/ConfiguracionTutoriales.vue'
import OpinionesTutoriales from '@/components/tutoriales/components/OpinionesTutoriales.vue'

const secciones = [
  { clave: 'videos', titulo: 'Videos y preguntas', icono: 'pi pi-video' },
  { clave: 'activacion', titulo: 'Activación y exentos', icono: 'pi pi-user-minus' },
  { clave: 'opiniones', titulo: 'Opiniones y dudas', icono: 'pi pi-comments' },
] as const
const seccion = ref<(typeof secciones)[number]['clave']>('videos')
</script>

<template>
  <NavBar titulo="Tutoriales" />
  <div class="px-3 pb-6 flex flex-col gap-4">
    <div class="flex flex-wrap gap-2" role="tablist">
      <v-button
        v-for="s in secciones"
        :key="s.clave"
        role="tab"
        :aria-selected="seccion === s.clave"
        :label="s.titulo"
        :icon="s.icono"
        size="small"
        :outlined="seccion !== s.clave"
        @click="seccion = s.clave"
      />
    </div>
    <GestorVideos v-if="seccion === 'videos'" />
    <ConfiguracionTutoriales v-else-if="seccion === 'activacion'" />
    <OpinionesTutoriales v-else />
  </div>
</template>
