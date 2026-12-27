<script setup lang="ts">
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
// Avisos y noticias de Inicio (Javier, 22-dic-2026). El texto se muestra como texto, nunca como HTML.
import { computed, ref } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { AxiosError } from 'axios'
import moment from 'moment'
import { verificarPermiso } from '@/guards/verificarPermiso'
import { leerSesion } from '@/helper/sesionLocal'
import { mensajeError, mensajeOk, pregunta } from '@/helper/mensajes'
import TarjetaInicio from './TarjetaInicio.vue'
import {
  deleteAviso,
  getAvisos,
  getAvisosVigentes,
  postAviso,
  putAviso,
  type Aviso,
  type DatosAviso,
} from '../services/inicio'

defineProps<{ orden?: number }>()

// Javier (23-dic-2026): solo su cuenta (perfil ADMIN) administra avisos; el servidor exige lo mismo
const puedeAdministrar = verificarPermiso('Avisos.Administrar') && leerSesion()?.data.perfil.nombre === 'ADMIN'
const queryClient = useQueryClient()

const { data: vigentes, isLoading } = useQuery({ queryKey: ['avisosVigentes'], queryFn: getAvisosVigentes })

const fechaCorta = (f?: string | null) => (f ? moment(f.slice(0, 10)).format('DD/MM/YYYY') : '')

// ---------- Administrar (solo con el permiso) ----------
const abierto = ref(false)
const { data: todos, isLoading: cargandoTodos } = useQuery({
  queryKey: ['avisos'],
  queryFn: getAvisos,
  enabled: computed(() => abierto.value && puedeAdministrar),
})

const vacio = (): { id: number | null; titulo: string; texto: string; inicio: Date | null; fin: Date | null; activo: boolean } => ({
  id: null,
  titulo: '',
  texto: '',
  inicio: new Date(),
  fin: null,
  activo: true,
})
const form = ref(vacio())
const editando = ref(false)
// El aviso en rojo solo aparece después de que la persona escribe o sale del campo (no al abrir el formulario)
const tocado = ref(false)

const nuevo = () => {
  form.value = vacio()
  tocado.value = false
  editando.value = true
}
const editar = (a: Aviso) => {
  form.value = {
    id: a.id,
    titulo: a.titulo,
    texto: a.texto ?? '',
    inicio: moment(a.fechaInicio.slice(0, 10)).toDate(),
    fin: a.fechaFin ? moment(a.fechaFin.slice(0, 10)).toDate() : null,
    activo: !!Number(a.activo),
  }
  tocado.value = true
  editando.value = true
}

const errorForm = computed(() => {
  const f = form.value
  if (!f.titulo.trim()) return 'Escribe el título.'
  if (!f.inicio) return 'Elige desde qué día se muestra.'
  if (f.fin && moment(f.fin).isBefore(moment(f.inicio), 'day')) return 'La fecha final no puede ser antes de la de inicio.'
  return ''
})

const refrescar = () => {
  queryClient.invalidateQueries({ queryKey: ['avisos'] })
  queryClient.invalidateQueries({ queryKey: ['avisosVigentes'] })
}
const alFallar = (error: AxiosError) => {
  const d = error.response?.data as { mensaje?: string; errors?: { message: string }[] } | undefined
  mensajeError(d?.errors?.[0]?.message || d?.mensaje || 'No se pudo guardar el aviso.')
}

const guardar = useMutation({
  mutationFn: () => {
    const f = form.value
    const datos: DatosAviso = {
      titulo: f.titulo.trim(),
      texto: f.texto.trim() || null,
      fechaInicio: moment(f.inicio).format('YYYY-MM-DD'),
      fechaFin: f.fin ? moment(f.fin).format('YYYY-MM-DD') : null,
      activo: f.activo,
    }
    return f.id ? putAviso(f.id, datos) : postAviso(datos)
  },
  onSuccess: () => {
    mensajeOk(form.value.id ? 'Aviso modificado' : 'Aviso creado')
    editando.value = false
    refrescar()
  },
  onError: alFallar,
})

const eliminar = useMutation({
  mutationFn: (id: number) => deleteAviso(id),
  onSuccess: () => {
    mensajeOk('Aviso eliminado')
    refrescar()
  },
  onError: alFallar,
})
const confirmarEliminar = (a: Aviso) => {
  pregunta('¿Eliminar este aviso?', `"${a.titulo}" dejará de mostrarse en Inicio.`).then(() => eliminar.mutate(a.id))
}

/** Inactivo (pausado), Programado (empieza después), Vencido (ya terminó) o Se muestra. */
const estadoAviso = (a: Aviso) => {
  const hoy = moment().format('YYYY-MM-DD')
  if (!Number(a.activo)) return 'Inactivo'
  if (a.fechaInicio.slice(0, 10) > hoy) return 'Programado'
  if (a.fechaFin && a.fechaFin.slice(0, 10) < hoy) return 'Vencido'
  return 'Se muestra'
}
const SEVERIDAD: Record<string, string> = { 'Se muestra': 'success', Programado: 'info', Vencido: 'secondary', Inactivo: 'secondary' }
</script>

<template>
  <TarjetaInicio titulo="Avisos y noticias" :orden="orden">
    <template #acciones>
      <v-button
        v-if="puedeAdministrar"
        icon="pi pi-pencil"
        label="Administrar"
        text
        size="small"
        @click="abierto = true"
      />
    </template>

    <div v-if="isLoading" class="flex flex-col gap-3">
      <v-skeleton height="2.5rem" v-for="i in 3" :key="i" />
    </div>
    <p v-else-if="!vigentes?.length" class="text-sm! text-neutral-500 dark:text-zinc-400 m-0 py-4">
      Sin avisos por ahora.
    </p>
    <ul v-else class="list-none p-0 m-0 divide-y divide-neutral-200 dark:divide-zinc-700">
      <li v-for="a in vigentes" :key="a.id" class="py-2.5">
        <div class="text-sm! font-semibold text-[#283d98] dark:text-[#8ea0f0]">{{ a.titulo }}</div>
        <div class="text-xs! text-neutral-500 dark:text-zinc-400 whitespace-pre-line">
          <span v-if="a.texto">{{ a.texto }} · </span>{{ fechaCorta(a.fechaInicio) }}
        </div>
      </li>
    </ul>
  </TarjetaInicio>

  <v-dialog
    v-if="puedeAdministrar"
    v-model:visible="abierto"
    modal
    header="Avisos y noticias"
    :style="{ width: '52rem' }"
    :breakpoints="{ '960px': '95vw' }"
    position="top"
    :contentStyle="{ minHeight: '27rem' }"
    @hide="editando = false"
  >
    <div v-if="editando" class="flex flex-col gap-4">
      <div class="flex flex-col gap-1">
        <label for="aviso-titulo" class="text-sm! font-medium">Título</label>
        <v-inputtext id="aviso-titulo" v-model="form.titulo" maxlength="120" @blur="tocado = true" @input="tocado = true" />
        <small class="text-neutral-500 dark:text-zinc-400">{{ form.titulo.length }} de 120</small>
      </div>
      <div class="flex flex-col gap-1">
        <label for="aviso-texto" class="text-sm! font-medium">Texto (opcional)</label>
        <v-textarea id="aviso-texto" v-model="form.texto" rows="3" maxlength="500" autoResize />
        <small class="text-neutral-500 dark:text-zinc-400">{{ form.texto.length }} de 500</small>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <div class="flex flex-col gap-1">
          <label for="aviso-inicio" class="text-sm! font-medium">Se muestra desde</label>
          <v-datepicker inputId="aviso-inicio" v-model="form.inicio" showIcon dateFormat="dd/mm/yy" />
        </div>
        <div class="flex flex-col gap-1">
          <label for="aviso-fin" class="text-sm! font-medium">Hasta (opcional)</label>
          <v-datepicker inputId="aviso-fin" v-model="form.fin" showIcon showClear dateFormat="dd/mm/yy" />
        </div>
        <div class="flex items-center gap-2 pb-2">
          <v-toggleswitch inputId="aviso-activo" v-model="form.activo" />
          <label for="aviso-activo" class="text-sm!">Activo</label>
        </div>
      </div>
      <small v-if="errorForm && tocado" class="text-red-600 dark:text-red-400">{{ errorForm }}</small>
      <div class="flex justify-end gap-2">
        <v-button label="Cancelar" severity="secondary" text @click="editando = false" />
        <v-button
          label="Guardar"
          icon="pi pi-check"
          :disabled="!!errorForm"
          :loading="guardar.isPending.value"
          @click="guardar.mutate()"
        />
      </div>
    </div>

    <div v-else class="flex flex-col gap-3">
      <div class="flex justify-end">
        <v-button icon="pi pi-plus" label="Nuevo aviso" size="small" @click="nuevo" />
      </div>
      <v-datatable :value="todos ?? []" :loading="cargandoTodos" size="small" paginator :rows="FILAS_POR_PAGINA" :rowsPerPageOptions="OPCIONES_FILAS" dataKey="id">
        <template #empty><EsqueletoTabla v-if="cargandoTodos" :renglones="4" /><template v-else>Todavía no hay avisos.</template></template>
        <v-column field="titulo" header="Título" />
        <v-column header="Vigencia">
          <template #body="{ data }">
            {{ fechaCorta(data.fechaInicio) }}{{ data.fechaFin ? ` al ${fechaCorta(data.fechaFin)}` : ' en adelante' }}
          </template>
        </v-column>
        <v-column header="Estado">
          <template #body="{ data }">
            <v-tag
              :value="estadoAviso(data)"
              :severity="SEVERIDAD[estadoAviso(data)]"
              class="whitespace-nowrap"
            />
          </template>
        </v-column>
        <v-column header="" style="width: 6rem">
          <template #body="{ data }">
            <div class="flex gap-1">
              <v-button icon="pi pi-pencil" text rounded size="small" aria-label="Editar" v-tooltip.top="'Editar'" @click="editar(data)" />
              <v-button
                icon="pi pi-trash"
                text
                rounded
                size="small"
                severity="danger"
                aria-label="Eliminar"
                v-tooltip.top="'Eliminar'"
                @click="confirmarEliminar(data)"
              />
            </div>
          </template>
        </v-column>
      </v-datatable>
    </div>
  </v-dialog>
</template>
