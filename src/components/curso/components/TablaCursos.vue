<script setup lang="ts">
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EstadoPunto from '@/components/comunes/EstadoPunto.vue'
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
import { verificarPermiso } from '@/guards/verificarPermiso'
import useCursos, { OPCIONES_DIVISION_CURSO } from '../composables/useCursos'
import useEliminar from '../composables/useEliminar'
import type { ICurso } from '../interfaces/curso'

const { cursos, isLoading: obteniendo, filters, division } = useCursos()
const { eliminar } = useEliminar()
</script>

<template>
  <v-datatable
    :value="cursos"
    showGridlines
    size="small"
    class="p-datatable-sm"
    responsiveLayout="scroll"
    v-model:filters="filters"
    :globalFilterFields="['clave', 'nombre', 'divisionTexto']"
    paginator
    :rows="FILAS_POR_PAGINA"
    :rowsPerPageOptions="OPCIONES_FILAS"
    :loading="obteniendo"
  >
    <template #header>
      <div class="flex justify-between items-center">
        <div class="flex gap-3 items-center">
          <v-iconfield>
            <v-inputicon>
              <i class="pi pi-search" />
            </v-inputicon>
            <v-inputtext v-model="filters['global'].value" placeholder="Buscar..." />
          </v-iconfield>
          <!-- Javier 16-dic-2026: filtro por División -->
          <v-select
            v-model="division"
            :options="OPCIONES_DIVISION_CURSO"
            optionLabel="item"
            optionValue="value"
            placeholder="División: todas"
            showClear
            class="w-48"
          />
        </div>
        <router-link :to="{ path: 'crear-curso' }" v-if="verificarPermiso('Cursos.Crear')">
          <v-button icon="pi pi-plus" label="Crear curso" size="small" />
        </router-link>
      </div>
    </template>

    <template #empty>
      <EsqueletoTabla v-if="obteniendo" />
      <template v-else>No se encontraron datos.</template>
    </template>

    <v-column field="id" header="ID" sortable />
    <v-column field="nombre" header="Nombre del curso" sortable />
    <!-- Javier 10-dic-2026 -->
    <v-column field="modalidad" header="Modalidad" sortable>
      <template #body="{ data }: { data: ICurso }">
        {{ data.modalidad === 'elearning' ? 'E-learning (Rankmi)' : 'CEK' }}
      </template>
    </v-column>

    <!-- Javier 16-dic-2026 -->
    <v-column field="divisionTexto" header="División" sortable />

    <v-column header="Requerimientos">
      <template #body="{ data }: { data: ICurso }">
        <div class="grid grid-cols-1 gap-1">
          <div
            v-for="item in data.requerimientosCursos"
            :key="item.id"
            class="bg-cyan-500 rounded-md p-1"
          >
            <span class="text-white">{{ item.requerimiento?.nombre }}</span>
          </div>
        </div>
      </template>
    </v-column>
    <v-column field="verificado" header="Estatus" sortable>
      <template #body="{ data }: { data: ICurso }">
        <EstadoPunto :valor="data.estatus" si="Activo" no="Inactivo" />
      </template>
    </v-column>

    <v-column
      header="Acciones"
      :exportable="false"
      v-if="
        verificarPermiso('Cursos.Bitacora') ||
        verificarPermiso('Cursos.Eliminar') ||
        verificarPermiso('Cursos.Modificar')
      "
    >
      <template #body="{ data }: { data: ICurso }">
        <div class="flex gap-2 justify-center">
          <router-link
            :to="{ name: 'modificar-curso', params: { id: data.id } }"
            v-if="verificarPermiso('Cursos.Modificar')"
          >
            <v-button icon="pi pi-pencil" severity="warn" size="small" />
          </router-link>
          <router-link
            :to="{ name: 'bitacora-curso', params: { id: data.id } }"
            v-if="verificarPermiso('Cursos.Bitacora')"
          >
            <v-button icon="pi pi-list" size="small" />
          </router-link>
          <v-button
            icon="pi pi-trash"
            severity="danger"
            size="small"
            @click="eliminar(data.id)"
            v-if="verificarPermiso('Cursos.Eliminar')"
          />
        </div>
      </template>
    </v-column>
  </v-datatable>
</template>

<style scoped></style>
