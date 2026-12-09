<script setup lang="ts">
import NavBar from '@/layout/NavBar.vue'
import TablaBuscador from '@/components/buscador/components/TablaBuscador.vue'
</script>

<template>
  <NavBar titulo="Buscador de capacitaciones" />

  <v-card>
    <template #content>
      <TablaBuscador />
    </template>
  </v-card>
</template>

<style scoped></style>
