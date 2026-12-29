<script setup lang="ts">
// Gestión de cartas descriptivas: cada carta cubre una familia de modelos. Se editan aquí y el PDF
// sale en el mismo formato horizontal de la carta de referencia (HD785 y HD1500).
import { computed, reactive, ref } from 'vue'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { FilterMatchMode } from '@primevue/core/api'
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
import { verificarPermiso } from '@/guards/verificarPermiso'
import { mensajeError, mensajeOk, mensajeWarning } from '@/helper/mensajes'
import VisorPdf from './VisorPdf.vue'
import { docCartaDescriptiva, nombreArchivo } from '../helpers/pdfCotizacion'
import {
  getCartas,
  getCatalogos,
  guardarCarta,
  mensajeDe,
  type ICarta,
} from '../services/cotizacion'

const queryClient = useQueryClient()
const puedeEditar = verificarPermiso('Cotizaciones.Cartas')
const { data: cartas, isLoading } = useQuery({
  queryKey: ['cotizaciones', 'cartas'],
  queryFn: getCartas,
})
const { data: cat } = useQuery({ queryKey: ['cotizacionesCatalogos'], queryFn: getCatalogos })
const filters = ref({
  global: { value: null as string | null, matchMode: FilterMatchMode.CONTAINS },
})
const nombresModelos = (ids: number[]) =>
  (cat.value?.modelos ?? [])
    .filter((m) => ids.includes(m.id))
    .map((m) => m.nombre)
    .join(', ')

type Seccion = { titulo: string; temas: string }
const vacia = () => ({
  id: null as number | null,
  nombre: '',
  titulo: 'AGENDA DEL CURSO DE ',
  modelosTexto: '',
  cursoId: null as number | null,
  objetivo: '',
  horasBase: 40,
  horario: '',
  requerimientos: '',
  lugar: '',
  maxParticipantes: 15,
  activo: true,
  modelos: [] as number[],
  temario: [{ titulo: 'OPERACIÓN Y MANTENIMIENTO', temas: '' }] as Seccion[],
})
const f = reactive(vacia())
const visible = ref(false)
const guardando = ref(false)

const abrir = (c?: ICarta) => {
  Object.assign(f, vacia())
  if (c)
    Object.assign(f, {
      id: c.id,
      nombre: c.nombre,
      titulo: c.titulo,
      cursoId: c.cursoId,
      objetivo: c.objetivo,
      horasBase: c.horasBase,
      maxParticipantes: c.maxParticipantes,
      modelosTexto: c.modelosTexto ?? '',
      horario: c.horario ?? '',
      requerimientos: c.requerimientos ?? '',
      lugar: c.lugar ?? '',
      activo: !!c.activo,
      modelos: [...c.modelos],
      temario: c.temario.map((s) => ({ titulo: s.titulo, temas: s.temas.join('\n') })),
    })
  visible.value = true
}
const quitarSeccion = (i: number) => f.temario.splice(i, 1)

const guardar = async () => {
  if (f.nombre.trim().length < 3) return mensajeWarning('Escribe el nombre de la carta.')
  if (f.objetivo.trim().length < 3) return mensajeWarning('Escribe el objetivo.')
  const temario = f.temario
    .map((s) => ({
      titulo: s.titulo.trim(),
      temas: s.temas
        .split('\n')
        .map((t) => t.replace(/^[-•]\s*/, '').trim())
        .filter(Boolean)
        .map((texto) => ({ texto })),
    }))
    .filter((s) => s.titulo)
  guardando.value = true
  try {
    const datos: Record<string, unknown> = { ...f, cursoId: f.cursoId ?? null, temario }
    delete datos.id
    const r = await guardarCarta(f.id, datos)
    mensajeOk(r.mensaje)
    queryClient.invalidateQueries({ queryKey: ['cotizaciones', 'cartas'] })
    queryClient.invalidateQueries({ queryKey: ['cotizacionesCatalogos'] })
    visible.value = false
  } catch (e) {
    mensajeError(mensajeDe(e))
  } finally {
    guardando.value = false
  }
}

// Vista previa del PDF con lo que está en pantalla (también sirve antes de guardar)
const pdfVisible = ref(false)
const pdfCarta = ref<ICarta | null>(null)
const verPdf = (c: ICarta) => {
  pdfCarta.value = c
  pdfVisible.value = true
}
const previa = (): ICarta => ({
  id: f.id ?? 0,
  nombre: f.nombre,
  titulo: f.titulo,
  modelosTexto: f.modelosTexto || null,
  cursoId: f.cursoId,
  objetivo: f.objetivo,
  horasBase: f.horasBase,
  horario: f.horario || null,
  requerimientos: f.requerimientos || null,
  lugar: f.lugar || null,
  maxParticipantes: f.maxParticipantes,
  temario: f.temario.map((s) => ({
    titulo: s.titulo,
    temas: s.temas
      .split('\n')
      .map((t) => t.replace(/^[-•]\s*/, '').trim())
      .filter(Boolean),
  })),
  activo: f.activo ? 1 : 0,
  modelos: f.modelos,
})
const archivo = computed(() => nombreArchivo(`Carta descriptiva ${pdfCarta.value?.nombre ?? ''}`))
</script>

<template>
  <v-datatable
    :value="cartas ?? []"
    showGridlines
    size="small"
    class="p-datatable-sm"
    responsiveLayout="scroll"
    v-model:filters="filters"
    :globalFilterFields="['nombre', 'titulo', 'modelosTexto']"
    paginator
    :rows="FILAS_POR_PAGINA"
    :rowsPerPageOptions="OPCIONES_FILAS"
    :loading="isLoading"
  >
    <template #header>
      <div class="flex flex-wrap items-center gap-3">
        <v-iconfield class="w-full sm:w-56">
          <v-inputicon><i class="pi pi-search" /></v-inputicon>
          <v-inputtext fluid v-model="filters.global.value" placeholder="Buscar..." />
        </v-iconfield>
        <span class="text-xs! text-neutral-500 dark:text-zinc-400"
          >El temario no va en la cotización: se manda la carta como anexo.</span
        >
        <v-button
          v-if="puedeEditar"
          class="ml-auto"
          icon="pi pi-plus"
          label="Crear carta"
          size="small"
          @click="abrir()"
        />
      </div>
    </template>
    <template #empty>
      <EsqueletoTabla v-if="isLoading" />
      <template v-else>No se encontraron datos.</template>
    </template>
    <v-column field="nombre" header="Carta" sortable />
    <v-column field="modelosTexto" header="Modelos en el título" sortable />
    <v-column header="Modelos ligados">
      <template #body="{ data }: { data: ICarta }">{{
        nombresModelos(data.modelos) || '—'
      }}</template>
    </v-column>
    <v-column field="horasBase" header="Horas" sortable />
    <v-column field="maxParticipantes" header="Máx." sortable />
    <v-column field="activo" header="Estatus" sortable>
      <template #body="{ data }: { data: ICarta }">
        <v-tag
          :value="data.activo ? 'Activa' : 'Inactiva'"
          :severity="data.activo ? 'success' : 'secondary'"
          class="w-full"
        />
      </template>
    </v-column>
    <v-column header="Acciones">
      <template #body="{ data }: { data: ICarta }">
        <div class="flex gap-2 justify-center">
          <v-button
            icon="pi pi-file-pdf"
            severity="danger"
            size="small"
            v-tooltip.top="'Ver PDF'"
            aria-label="Ver PDF"
            @click="verPdf(data)"
          />
          <v-button
            v-if="puedeEditar"
            icon="pi pi-pencil"
            severity="warn"
            size="small"
            v-tooltip.top="'Modificar'"
            aria-label="Modificar"
            @click="abrir(data)"
          />
        </div>
      </template>
    </v-column>
  </v-datatable>

  <v-dialog
    v-model:visible="visible"
    modal
    maximizable
    :header="f.id ? 'Modificar carta descriptiva' : 'Crear carta descriptiva'"
    :style="{ width: '85%', maxWidth: '1200px' }"
  >
    <form class="flex flex-col gap-4" @submit.prevent="guardar">
      <v-fieldset legend="Carta">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label for="carta-nombre">Nombre (familia de equipos)</label>
            <v-inputtext id="carta-nombre" fluid v-model="f.nombre" maxlength="150" />
          </div>
          <div>
            <label for="carta-modelos">Modelos de la familia</label>
            <v-multiselect
              inputId="carta-modelos"
              fluid
              filter
              v-model="f.modelos"
              :options="cat?.modelos ?? []"
              optionLabel="nombre"
              optionValue="id"
              display="chip"
              :maxSelectedLabels="4"
            />
          </div>
          <div class="md:col-span-2">
            <label for="carta-titulo">Título de la agenda</label>
            <v-inputtext id="carta-titulo" fluid v-model="f.titulo" maxlength="300" />
          </div>
          <div>
            <label for="carta-modelos-texto">Modelos en el título</label>
            <v-inputtext
              id="carta-modelos-texto"
              fluid
              v-model="f.modelosTexto"
              maxlength="200"
              placeholder="HD785 y HD1500"
            />
          </div>
          <div>
            <label for="carta-curso">Curso del catálogo</label>
            <v-select
              inputId="carta-curso"
              fluid
              filter
              showClear
              v-model="f.cursoId"
              :options="cat?.cursos ?? []"
              optionLabel="nombre"
              optionValue="id"
            />
          </div>
          <div>
            <label for="carta-horas">Horas base</label>
            <v-inputnumber
              inputId="carta-horas"
              fluid
              v-model="f.horasBase"
              :min="1"
              :max="400"
              showButtons
              suffix=" h"
            />
          </div>
          <div>
            <label for="carta-max">Participantes máximo por grupo</label>
            <v-inputnumber
              inputId="carta-max"
              fluid
              v-model="f.maxParticipantes"
              :min="1"
              :max="500"
              showButtons
            />
          </div>
          <div class="flex items-center gap-2">
            <v-toggleswitch inputId="carta-activa" v-model="f.activo" />
            <label for="carta-activa">Activa (se puede elegir al cotizar)</label>
          </div>
        </div>
      </v-fieldset>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <v-fieldset legend="Columna izquierda">
          <div class="flex flex-col gap-3">
            <div>
              <label for="carta-objetivo">Objetivo</label>
              <v-textarea
                id="carta-objetivo"
                fluid
                autoResize
                rows="3"
                v-model="f.objetivo"
                maxlength="3000"
              />
            </div>
            <div>
              <label for="carta-horario">Duración y horario (un renglón por punto)</label>
              <v-textarea
                id="carta-horario"
                fluid
                autoResize
                rows="3"
                v-model="f.horario"
                maxlength="1000"
              />
            </div>
            <div>
              <label for="carta-req">Requerimientos de los participantes</label>
              <v-textarea
                id="carta-req"
                fluid
                autoResize
                rows="3"
                v-model="f.requerimientos"
                maxlength="2000"
              />
            </div>
            <div>
              <label for="carta-lugar">Del lugar de instrucción (sub-puntos con «- »)</label>
              <v-textarea
                id="carta-lugar"
                fluid
                autoResize
                rows="4"
                v-model="f.lugar"
                maxlength="2000"
              />
            </div>
          </div>
        </v-fieldset>
        <v-fieldset legend="Temario">
          <div class="flex flex-col gap-3">
            <div
              v-for="(s, i) in f.temario"
              :key="i"
              class="flex flex-col gap-1 border-b border-neutral-200 dark:border-zinc-700 pb-3"
            >
              <div class="flex gap-2">
                <v-inputtext
                  fluid
                  v-model="s.titulo"
                  maxlength="150"
                  placeholder="Título de la sección"
                  :aria-label="`Sección ${i + 1}`"
                />
                <v-button
                  type="button"
                  icon="pi pi-trash"
                  severity="danger"
                  text
                  size="small"
                  aria-label="Quitar sección"
                  @click="quitarSeccion(i)"
                />
              </div>
              <v-textarea
                fluid
                autoResize
                rows="6"
                v-model="s.temas"
                placeholder="Un tema por renglón"
                :aria-label="`Temas de la sección ${i + 1}`"
              />
            </div>
            <v-button
              type="button"
              icon="pi pi-plus"
              label="Agregar sección"
              size="small"
              severity="secondary"
              class="self-start"
              :disabled="f.temario.length >= 20"
              @click="f.temario.push({ titulo: '', temas: '' })"
            />
          </div>
        </v-fieldset>
      </div>

      <div class="flex justify-end gap-3">
        <v-button
          type="button"
          icon="pi pi-file-pdf"
          label="Vista previa"
          severity="secondary"
          @click="verPdf(previa())"
        />
        <v-button type="button" label="Cancelar" severity="secondary" @click="visible = false" />
        <v-button type="submit" icon="pi pi-save" label="Guardar" :loading="guardando" />
      </div>
    </form>
  </v-dialog>

  <VisorPdf
    v-if="pdfCarta"
    v-model:visible="pdfVisible"
    titulo="Carta descriptiva"
    :archivo="archivo"
    :documento="async () => docCartaDescriptiva(pdfCarta!)"
  />
</template>
