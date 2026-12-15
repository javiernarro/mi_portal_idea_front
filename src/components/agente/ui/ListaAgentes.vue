<script setup lang="ts">
import TablaAgentes from '../components/TablaAgentes.vue'
</script>

<template>
  <v-card>
    <template #title></template>
    <template #content>
      <TablaAgentes />
    </template>
  </v-card>

  <router-view></router-view>
</template>

<style scoped></style>
