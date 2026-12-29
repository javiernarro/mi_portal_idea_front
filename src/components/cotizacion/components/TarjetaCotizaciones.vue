<script setup lang="ts">
// Inicio: cotizaciones del año por estado e importe aceptado (solo con Cotizaciones.Ver).
import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import TarjetaInicio from '@/components/inicio/components/TarjetaInicio.vue'
import { dinero, getResumen, PUNTO } from '../services/cotizacion'

defineProps<{ orden?: number }>()
const { data: r } = useQuery({ queryKey: ['cotizaciones', 'resumen'], queryFn: getResumen })
const filas = computed(() =>
  (['Enviada', 'En negociación', 'Aceptada', 'Con orden'] as const).map((e) => ({
    e,
    n: r.value?.porEstado[e] ?? 0,
    punto: PUNTO[e],
  })),
)
</script>

<template>
  <TarjetaInicio titulo="Cotizaciones" :orden="orden">
    <template #acciones>
      <router-link
        :to="{ name: 'lista-cotizaciones' }"
        class="text-xs! text-[#283d98] dark:text-[#8ea0f0] hover:underline"
        >Ver</router-link
      >
    </template>
    <div
      v-for="f in filas"
      :key="f.e"
      class="flex items-center gap-2 text-sm! text-neutral-700 dark:text-zinc-200 leading-6"
    >
      <span class="w-2 h-2 rounded-full shrink-0" :class="f.punto" aria-hidden="true"></span>
      <span class="flex-1 truncate">{{ f.e }}</span>
      <span class="font-semibold tabular-nums">{{ f.n }}</span>
    </div>
    <p class="m-0 mt-1 text-xs! text-neutral-500 dark:text-zinc-400">
      Aceptado {{ r?.anio }}:
      <template v-if="r?.aceptado.length"
        ><span
          v-for="(a, i) in r.aceptado"
          :key="a.moneda"
          class="font-semibold text-[#283d98] dark:text-[#8ea0f0]"
          >{{ i ? ' · ' : '' }}{{ dinero(a.importe, a.moneda) }}</span
        ></template
      >
      <span v-else class="font-semibold">$ 0.00</span>
      <span v-if="r?.porVencer"> · {{ r.porVencer }} por vencer</span>
    </p>
  </TarjetaInicio>
</template>
