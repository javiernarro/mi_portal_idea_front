<script setup lang="ts">
// Tarjeta del tablero de Inicio: mismo blanco, radio y sombra que las tarjetas del portal
defineProps<{ titulo?: string; orden?: number }>()
</script>

<template>
  <section
    class="mov-entrada bg-white dark:bg-zinc-800 rounded-xl shadow-2xs p-4 min-w-0 flex flex-col"
    :style="{ '--mov-i': Math.min(orden ?? 0, 4) }"
  >
    <header v-if="titulo || $slots.acciones" class="flex items-center justify-between gap-2 mb-3">
      <h2 class="text-xs! font-semibold! uppercase tracking-wider text-neutral-500 dark:text-zinc-400 m-0!">
        {{ titulo }}
      </h2>
      <slot name="acciones" />
    </header>
    <div class="tarjeta-cuerpo flex-1 min-h-0 flex flex-col">
      <slot />
    </div>
  </section>
</template>
