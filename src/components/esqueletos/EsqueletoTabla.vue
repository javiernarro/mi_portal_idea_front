<script setup lang="ts">
// Indicador de carga único para las tablas: renglones grises en el lugar de los datos
// (junto con la barra azul superior). Sustituye al círculo con "Cargando datos...".
withDefaults(defineProps<{ renglones?: number }>(), { renglones: 6 })
</script>

<template>
  <div class="esqueleto-tabla flex flex-col gap-2 py-1" aria-hidden="true">
    <v-skeleton v-for="n in renglones" :key="n" height="1.6rem" />
  </div>
</template>
