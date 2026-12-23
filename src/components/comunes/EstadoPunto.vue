<script setup lang="ts">
// Refero (Javier, 23-dic-2026): Sí / No y Activo / Inactivo como punto + texto en las tablas, en lugar de un
// recuadro de color lleno. Verde = sí o activo; gris = no o inactivo. Así el color queda para lo que importa.
defineProps<{ valor: unknown; si?: string; no?: string }>()
</script>

<template>
  <span class="inline-flex items-center gap-1.5 whitespace-nowrap">
    <span
      class="w-[7px] h-[7px] rounded-full shrink-0"
      :class="valor ? 'bg-green-500 dark:bg-green-400' : 'bg-neutral-400 dark:bg-zinc-500'"
      aria-hidden="true"
    ></span>
    <span>{{ valor ? (si ?? 'Sí') : (no ?? 'No') }}</span>
  </span>
</template>
