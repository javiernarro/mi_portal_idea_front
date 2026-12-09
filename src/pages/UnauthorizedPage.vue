<script setup lang="ts">
import router from '@/router'
import NavBar from '@/layout/NavBar.vue'
</script>

<template>
  <!-- Javier 9-dic-2026: la barra de arriba (nombre, avisos y cerrar sesión) también se ve aquí -->
  <NavBar titulo="Sin autorización" />
  <div class="h-[calc(100vh-10rem)] w-full flex flex-col justify-center items-center">
    <i class="pi pi-eye-slash" style="font-size: 6rem"></i>
    <span class="text-5xl! font-bold mt-5">¡Lo sentimos!</span>
    <span class="text-5xl! font-bold mt-5 text-center!">
      No tienes autorización para acceder a este recurso.
    </span>
    <v-button label="Regresar" icon="pi pi-undo" class="mt-5" @click="router.back" />
  </div>
</template>

<style scoped></style>
