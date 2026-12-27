<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import Swal from '@/helper/swal'
import NavBar from '@/layout/NavBar.vue'
import DialogoReglamento from '@/components/alimentosHospedaje/components/DialogoReglamento.vue'
import type { IMiReserva } from '@/components/alimentosHospedaje/interfaces/alimentosHospedaje'
import {
  getMiHospedaje,
  postRegistroCaseta,
} from '@/components/alimentosHospedaje/services/alimentosHospedaje'
import { mostrarError } from '@/components/alimentosHospedaje/composables/useAlimentosHospedaje'
import { ESTADOS_RESERVA, TIEMPOS } from '@/components/alimentosHospedaje/helpers/estados'
import { rango } from '@/components/alimentosHospedaje/helpers/fechas'

const route = useRoute()
const queryClient = useQueryClient()
const { data, isLoading } = useQuery({ queryKey: ['miHospedaje'], queryFn: getMiHospedaje })
const reservas = computed<IMiReserva[]>(() => data.value ?? [])

// Código del QR de Caseta (viene en la liga que abre el teléfono)
const codigo = computed(() => {
  const c = route.query.caseta ?? sessionStorage.getItem('ah-caseta')
  return typeof c === 'string' && c ? c : null
})
const registrando = ref<number | null>(null)

// Reglamento: se lee y acepta en cada llegada; también se puede consultar en cualquier momento
const verReglamento = ref(false)
const aceptarReglamento = ref(false)
const pendienteLlegada = ref<IMiReserva | null>(null)

const pedirLlegada = (r: IMiReserva) => {
  pendienteLlegada.value = r
  aceptarReglamento.value = true
}

const reglamentoAceptado = async (version: string) => {
  const r = pendienteLlegada.value
  if (!r) return
  const ok = await registrar(r, 'llegada', version)
  if (ok) aceptarReglamento.value = false
}

const ubicacion = () =>
  new Promise<GeolocationPosition>((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Este teléfono no comparte su ubicación.'))
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0,
    })
  })

const registrar = async (r: IMiReserva, accion: 'llegada' | 'salida', reglamento?: string) => {
  if (!codigo.value) return false
  registrando.value = r.id
  try {
    const pos = await ubicacion()
    const res = await postRegistroCaseta({
      codigo: codigo.value,
      accion,
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      precision: pos.coords.accuracy,
      reglamento,
    })
    if (res) {
      sessionStorage.removeItem('ah-caseta')
      Swal.fire({
        icon: 'success',
        title: accion === 'llegada' ? '¡Bienvenido!' : '¡Buen viaje!',
        text:
          accion === 'llegada'
            ? `Llegada registrada. Tu lugar: ${lugar(r)}.`
            : 'Salida registrada. Gracias.',
      })
      queryClient.invalidateQueries({ queryKey: ['miHospedaje'] })
      return true
    }
  } catch (e) {
    const geo = e as GeolocationPositionError
    if (typeof geo?.code === 'number')
      Swal.fire({
        icon: 'warning',
        title: 'Sin ubicación',
        text: 'Permite que el portal use la ubicación de tu teléfono y vuelve a intentar.',
      })
    else mostrarError(e)
  } finally {
    registrando.value = null
  }
  return false
}

const lugar = (r: IMiReserva) => (r.cama ? `${r.habitacion} · Cama ${r.cama}` : r.habitacion)
const comidas = (r: IMiReserva) =>
  rango(r.entradaFecha, r.salidaFecha)
    .map((f) => ({
      fecha: f,
      lista: TIEMPOS.filter((t) => r.servicios.some((s) => s.fecha === f && s.tiempo === t.value)).map((t) => t.label),
    }))
    .filter((d) => d.lista.length)

// Tarjeta tipo pase: "mar 22 dic", noches de la estancia y paso actual (0 Reservada, 1 Llegada, 2 Salida)
const DIAS_PASE = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MESES_PASE = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const fechaPase = (iso: string, conMes = true) => {
  const [y = 1970, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number)
  const f = new Date(y, m - 1, d)
  return `${DIAS_PASE[f.getDay()]} ${d}${conMes ? ' ' + MESES_PASE[m - 1] : ''}`
}
const nochesDe = (r: IMiReserva) =>
  Math.max(1, Math.round((Date.parse(r.salidaFecha.slice(0, 10)) - Date.parse(r.entradaFecha.slice(0, 10))) / 86400000))
const PASOS = ['Reservada', 'Llegada', 'Salida']
const pasoActual = (r: IMiReserva) => (r.estado === 'FINALIZADA' ? 3 : r.estado === 'EN_CASA' ? 1 : 0)
</script>

<template>
  <NavBar titulo="Mi hospedaje" />

  <v-card>
    <template #content>
      <div class="flex flex-col gap-4">
        <div
          v-if="codigo"
          class="rounded-md border border-blue-200 bg-blue-50/70 dark:border-blue-800 dark:bg-blue-950/50 p-3 text-sm text-blue-900 dark:text-blue-100"
        >
          <i class="pi pi-qrcode" /> Estás en Caseta. Toca "Registrar llegada" o "Registrar salida"
          y permite el uso de tu ubicación.
        </div>

        <div v-if="isLoading" class="flex flex-col gap-2">
          <v-skeleton height="140px" />
        </div>
        <div v-else-if="!reservas.length" class="text-neutral-600 dark:text-zinc-300">
          No tienes hospedaje asignado en el Centro de Entrenamiento.
        </div>

        <div
          v-for="r in reservas"
          :key="r.id"
          class="rounded-lg border border-neutral-200 dark:border-zinc-700 p-4 flex flex-col gap-3"
        >
          <!-- Refero (Javier, 23-dic-2026): tarjeta tipo pase -->
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="text-[11px]! font-semibold uppercase tracking-wider text-neutral-500 dark:text-zinc-400">Tu lugar</div>
              <div class="text-2xl! font-bold tracking-tight leading-tight text-[#283d98] dark:text-[#8ea0f0]">
                {{ lugar(r) }}
              </div>
              <div class="text-sm text-neutral-500 dark:text-zinc-400 break-all">
                {{ r.folio }}<template v-if="r.detalleMotivo"> · {{ r.detalleMotivo }}</template>
              </div>
            </div>
            <v-tag
              :value="ESTADOS_RESERVA[r.estado].label"
              :severity="ESTADOS_RESERVA[r.estado].severity"
            />
          </div>

          <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-t border-dashed border-neutral-300 dark:border-zinc-600 pt-3">
            <div>
              <div class="text-[11px]! font-semibold uppercase tracking-wider text-neutral-500 dark:text-zinc-400">Entrada</div>
              <div class="text-lg! font-bold">{{ fechaPase(r.entradaFecha) }}</div>
              <div class="text-sm text-neutral-500 dark:text-zinc-400">{{ r.entradaHora }}</div>
            </div>
            <div class="text-center text-sm text-neutral-500 dark:text-zinc-400">
              {{ nochesDe(r) }} {{ nochesDe(r) === 1 ? 'noche' : 'noches' }}
              <div><i class="pi pi-arrow-right text-xs!" aria-hidden="true"></i></div>
            </div>
            <div class="text-right">
              <div class="text-[11px]! font-semibold uppercase tracking-wider text-neutral-500 dark:text-zinc-400">Salida</div>
              <div class="text-lg! font-bold">{{ fechaPase(r.salidaFecha) }}</div>
              <div class="text-sm text-neutral-500 dark:text-zinc-400">{{ r.salidaHora }}</div>
            </div>
          </div>

          <!-- Pasos: avanzan solos con el estado de la reserva -->
          <ol
            v-if="r.estado !== 'CANCELADA'"
            class="list-none m-0 p-0 grid grid-cols-3 border-t border-dashed border-neutral-300 dark:border-zinc-600 pt-3"
          >
            <li v-for="(paso, i) in PASOS" :key="paso" class="flex flex-col items-center gap-1 text-xs!">
              <span
                class="w-6 h-6 rounded-full flex items-center justify-center text-xs! font-semibold border"
                :class="
                  i < pasoActual(r)
                    ? 'bg-[#283d98] border-[#283d98] text-white dark:bg-[#8ea0f0] dark:border-[#8ea0f0] dark:text-zinc-900'
                    : i === pasoActual(r)
                      ? 'bg-[#283d98] border-[#283d98] text-white dark:bg-[#8ea0f0] dark:border-[#8ea0f0] dark:text-zinc-900 ring-4 ring-[#283d98]/15 dark:ring-[#8ea0f0]/20'
                      : 'border-neutral-300 text-neutral-500 dark:border-zinc-600 dark:text-zinc-400'
                "
              >
                <i v-if="i < pasoActual(r)" class="pi pi-check text-[10px]!" aria-hidden="true"></i>
                <template v-else>{{ i + 1 }}</template>
              </span>
              <span class="text-xs!" :class="i <= pasoActual(r) ? 'font-medium' : 'text-neutral-500 dark:text-zinc-400'">{{ paso }}</span>
            </li>
          </ol>

          <div v-if="comidas(r).length" class="text-sm border-t border-dashed border-neutral-300 dark:border-zinc-600 pt-3">
            <div class="text-[11px]! font-semibold uppercase tracking-wider text-neutral-500 dark:text-zinc-400 mb-1.5">Alimentos</div>
            <div v-for="d in comidas(r)" :key="d.fecha" class="flex items-center gap-3 py-0.5">
              <span class="w-16 shrink-0 text-neutral-500 dark:text-zinc-400 text-sm">{{ fechaPase(d.fecha, false) }}</span>
              <span class="flex flex-wrap gap-1.5">
                <span
                  v-for="t in d.lista"
                  :key="t"
                  class="rounded-full px-2.5 py-0.5 text-xs! font-medium bg-[#eef1fc] text-[#283d98] dark:bg-[#8ea0f0]/15 dark:text-[#8ea0f0]"
                  >{{ t }}</span
                >
              </span>
            </div>
          </div>

          <div v-if="r.estado !== 'CANCELADA'" class="text-sm text-neutral-600 dark:text-zinc-300">
            <b>Reglamento del Hostal:</b>
            {{
              r.estado === 'RESERVADA'
                ? 'lo aceptas al registrar tu llegada.'
                : 'lo aceptaste al registrar tu llegada.'
            }}
            <a class="cursor-pointer underline" @click="verReglamento = true">Ver reglamento</a>
          </div>

          <div class="flex flex-wrap gap-2">
            <v-button
              v-if="r.puedeLlegar"
              label="Registrar llegada"
              icon="pi pi-sign-in"
              :disabled="!codigo"
              :loading="registrando === r.id"
              @click="pedirLlegada(r)"
            />
            <v-button
              v-if="r.puedeSalir"
              label="Registrar salida"
              icon="pi pi-sign-out"
              :disabled="!codigo"
              :loading="registrando === r.id"
              @click="registrar(r, 'salida')"
            />
            <small
              v-if="(r.puedeLlegar || r.puedeSalir) && !codigo"
              class="self-center text-neutral-500 dark:text-zinc-400"
            >
              Para registrar, escanea el QR de Caseta con tu teléfono.
            </small>
          </div>
        </div>
      </div>
    </template>
  </v-card>

  <DialogoReglamento v-model:visible="verReglamento" />
  <DialogoReglamento
    v-model:visible="aceptarReglamento"
    para-aceptar
    :cargando="registrando !== null"
    @aceptar="reglamentoAceptado"
  />
</template>
