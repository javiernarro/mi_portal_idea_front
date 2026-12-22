<script setup lang="ts">
import { progresoVisible } from '@/helper/progreso'
</script>

<template>
  <div class="barra-progreso" :class="{ activa: progresoVisible }" role="progressbar" aria-hidden="true">
    <span></span>
  </div>
</template>

<style scoped>
.barra-progreso {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  z-index: 5500;
  pointer-events: none;
  opacity: 0;
  transition: opacity 200ms var(--mov-curva);
}
.barra-progreso.activa {
  opacity: 1;
}
.barra-progreso span {
  display: block;
  height: 100%;
  width: 40%;
  background: #283d98;
  border-radius: 0 2px 2px 0;
  animation: barra-avance 1200ms var(--mov-curva) infinite;
}
:global(.app-dark) .barra-progreso span {
  background: #8ea0f0;
}
@keyframes barra-avance {
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(250%);
  }
}
@media (prefers-reduced-motion: reduce) {
  .barra-progreso span {
    animation: none;
    width: 100%;
  }
}
</style>
