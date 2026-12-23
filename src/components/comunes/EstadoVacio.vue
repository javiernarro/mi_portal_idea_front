<script setup lang="ts">
// Refero (Javier, 23-dic-2026): estado vacío con ícono en círculo azul tenue, título corto y una línea que
// explica qué va a aparecer ahí.
defineProps<{ icono: string; titulo: string; texto?: string }>()
</script>

<template>
  <div class="estado-vacio py-6 text-center">
    <div
      class="w-11 h-11 rounded-full mx-auto mb-2.5 flex items-center justify-center bg-[#eef1fc] text-[#283d98] dark:bg-[#8ea0f0]/14 dark:text-[#8ea0f0]"
      aria-hidden="true"
    >
      <i :class="['pi', icono, 'text-lg!']"></i>
    </div>
    <div class="font-semibold text-neutral-800 dark:text-zinc-100">{{ titulo }}</div>
    <div v-if="texto" class="text-xs! text-neutral-500 dark:text-zinc-400 mt-1 max-w-md mx-auto">
      {{ texto }}
    </div>
  </div>
</template>
