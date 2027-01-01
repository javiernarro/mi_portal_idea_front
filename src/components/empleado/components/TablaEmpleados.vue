<script setup lang="ts">
import { exportarSeguro } from '@/helper/csvSeguro'
import { FILAS_POR_PAGINA, OPCIONES_FILAS } from '@/helper/paginacion'
import EstadoPunto from '@/components/comunes/EstadoPunto.vue'
import EsqueletoTabla from '@/components/esqueletos/EsqueletoTabla.vue'
import type { DataTableFilterEvent } from 'primevue/datatable'
import useActivar from '../composables/useActivar'
import useDesactivar from '../composables/useDesactivar'
import useEliminar from '../composables/useEliminar'
import useEmpleados from '../composables/useEmpleados'
import type { IEmpleado } from '../interfaces/empleado'
import { esAdmin, verificarPermiso } from '@/guards/verificarPermiso'
import type { IEmpresa } from '@/components/empresa/interfaces/empresa'
import useDatos from '../../../composables/useDatos'
import useEmpresasPorNombre from '@/components/empresa/composables/useEmpresasPorNombre'
import { computed, ref } from 'vue'

const { empleados, empresa, instructor, tipo, isLoading: obteniendo, filters } = useEmpleados()
const { opcionesInstructor, opcionesTipoEmpleado } = useDatos()
const { eliminar } = useEliminar()
const { activarUsuario, isPending: activando } = useActivar()
const { desactivarEmpleado, isPending: desactivando } = useDesactivar()
const { empresas, buscarEmpresa } = useEmpresasPorNombre()
const dt = ref()

// Etiquetas de los filtros que no están en su valor inicial
const empresaNombre = ref('')
const filtrados = ref<number | null>(null)
const visibles = computed(() => (filters.value.global.value ? (filtrados.value ?? empleados.value.length) : empleados.value.length))
const etiquetaDe = (opciones: { item: string; value: string }[], valor: string | null) =>
  (opciones.find((o) => o.value === valor)?.item ?? valor ?? '').replace(/^Si$/, 'Sí')
const filtrosAplicados = computed(() => {
  const lista: { clave: string; etiqueta: string; quitar: () => void }[] = []
  if (empresa.value !== -100 && empresa.value !== null)
    lista.push({ clave: 'empresa', etiqueta: `Empresa: ${empresaNombre.value || empresa.value}`, quitar: () => (empresa.value = -100) })
  if (instructor.value !== 'todos')
    lista.push({ clave: 'instructor', etiqueta: `Instructor: ${etiquetaDe(opcionesInstructor.value, instructor.value)}`, quitar: () => (instructor.value = 'todos') })
  if (tipo.value !== 'todos')
    lista.push({ clave: 'tipo', etiqueta: `Tipo: ${etiquetaDe(opcionesTipoEmpleado.value, tipo.value)}`, quitar: () => (tipo.value = 'todos') })
  if (filters.value.global.value)
    lista.push({ clave: 'buscar', etiqueta: `Búsqueda: "${filters.value.global.value}"`, quitar: () => (filters.value.global.value = null) })
  return lista
})
const quitarTodos = () => filtrosAplicados.value.forEach((f) => f.quitar())
// P-8/M-038: los textos que Excel tomaría como fórmula salen con apóstrofo
const exportCSV = () => {
  dt.value.exportCSV()
}
</script>

<template>
  <v-datatable
    :value="empleados"
    showGridlines
    size="small"
    class="p-datatable-sm tabla-acciones-fija"
    responsiveLayout="scroll"
    rowHover
    v-model:filters="filters"
    :globalFilterFields="['nombreCompleto', 'email', 'usuario', 'idUsuario']"
    :exportFunction="exportarSeguro"
    paginator
    :rows="FILAS_POR_PAGINA"
    :rowsPerPageOptions="OPCIONES_FILAS"
    :loading="obteniendo"
    ref="dt"
    @filter="(e: DataTableFilterEvent) => (filtrados = e.filteredValue?.length ?? null)"
  >
    <template #header>
      <div className="grid grid-cols-12 gap-4">
        <div class="col-span-2">
          <v-iconfield>
            <v-inputicon>
              <i class="pi pi-search" />
            </v-inputicon>
            <v-inputtext fluid v-model="filters['global'].value" placeholder="Buscar..." />
          </v-iconfield>
        </div>
        <div className="col-span-2 col-start-3 row-start-1">
          <v-floatlabel variant="on">
            <v-autocomplete
              fluid
              :modelValue="'Todas'"
              :suggestions="empresas"
              @complete="buscarEmpresa"
              optionLabel="razonSocial"
              @update:modelValue="
                (values: IEmpresa) => {
                  if (typeof values === 'object') {
                    empresa = values.id
                    empresaNombre = values.razonSocial
                  }
                }
              "
            />
            <label for="empresa">Empresa</label>
          </v-floatlabel>
        </div>
        <div className="col-span-2 col-start-5 row-start-1">
          <v-floatlabel variant="on">
            <v-select
              fluid
              v-model="instructor"
              :options="opcionesInstructor"
              optionLabel="item"
              optionValue="value"
            />
            <label for="instructor">Instructor</label>
          </v-floatlabel>
        </div>
        <div className="col-span-2 col-start-7 row-start-1">
          <v-floatlabel variant="on">
            <v-select
              fluid
              v-model="tipo"
              :options="opcionesTipoEmpleado"
              optionLabel="item"
              optionValue="value"
            />
            <label for="tipoEmpleado">Tipo de empleado</label>
          </v-floatlabel>
        </div>
        <div className="col-span-2 col-start-11 row-start-1">
          <router-link :to="{ path: 'crear-empleado' }" v-if="verificarPermiso('Empleados.Crear')">
            <v-button icon="pi pi-plus" label="Crear empleado" size="small" class="w-full" />
          </router-link>
        </div>
        <!-- Exportar la lista completa: solo el Administrador (Javier, 22-nov) -->
        <div className="col-span-2 col-start-13 row-start-1" v-if="esAdmin()">
          <v-button
            icon="pi pi-external-link"
            label="Exportar"
            @click="exportCSV"
            size="small"
            class="w-full bg-green-600! border-green-600! hover:bg-green-500! hover:border-green-500!"
          />
        </div>
      </div>
      <!-- Refero (Javier, 23-dic-2026): filtros aplicados como etiquetas con ✕, "Quitar todos" y conteo -->
      <div v-if="filtrosAplicados.length" class="flex flex-wrap items-center gap-2 mt-3 text-xs!">
        <span class="text-neutral-500 dark:text-zinc-400 text-xs!">Filtros aplicados:</span>
        <span
          v-for="f in filtrosAplicados"
          :key="f.clave"
          class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 bg-[#eef1fc] text-[#283d98] dark:bg-[#8ea0f0]/15 dark:text-[#8ea0f0] text-xs! font-medium"
        >
          {{ f.etiqueta }}
          <button
            type="button"
            class="cursor-pointer leading-none opacity-70 hover:opacity-100"
            :aria-label="`Quitar filtro ${f.etiqueta}`"
            @click="f.quitar()"
          >
            <i class="pi pi-times text-[10px]!"></i>
          </button>
        </span>
        <button type="button" class="text-xs! text-[#283d98] dark:text-[#8ea0f0] underline cursor-pointer" @click="quitarTodos">
          Quitar todos
        </button>
        <span class="ml-auto text-xs! text-neutral-500 dark:text-zinc-400 tabular-nums">{{ visibles }} empleados</span>
      </div>
    </template>

    <template #empty>
      <EsqueletoTabla v-if="obteniendo" />
      <template v-else>No se encontraron datos.</template>
    </template>

    <v-column field="id" header="ID" sortable />
    <v-column field="tipo" header="Tipo empleado" sortable>
      <template #body="{ data }: { data: IEmpleado }">
        <v-tag class="w-full" :severity="data.tipo == 'interno' ? '' : 'warn'" :value="data.tipo" />
      </template>
    </v-column>
    <v-column field="idUsuario" header="Número de empleado" sortable />
    <v-column field="usuario" header="Usuario" sortable />
    <v-column field="activo" header="Estatus" sortable>
      <template #body="{ data }: { data: IEmpleado }">
        <EstadoPunto :valor="data.activo" si="Activo" no="Inactivo" />
      </template>
    </v-column>
    <v-column field="nombreCompleto" header="Nombre" sortable>
      <template #body="{ data }: { data: IEmpleado }">
        <span class="whitespace-nowrap">{{ data.nombreCompleto }}</span>
      </template>
    </v-column>
    <v-column field="instructor" header="Instructor" sortable>
      <template #body="{ data }: { data: IEmpleado }">
        <EstadoPunto :valor="data.instructor" />
      </template>
    </v-column>
    <v-column field="empresa.razonSocial" header="Empresa" sortable>
      <template #body="{ data }: { data: IEmpleado }">
        <div
          v-if="data.empresa"
          class="max-w-56 truncate"
          v-tooltip.top="`${data.empresa?.razonSocial}/${data.empresa?.rfc}`"
        >
          {{ data.empresa?.razonSocial }}/{{ data.empresa?.rfc }}
        </div>
      </template>
    </v-column>
    <v-column field="sucursal.nombre" header="Sucursal" sortable></v-column>
    <v-column field="email" header="Email" sortable />
    <v-column field="perfil.nombre" header="Perfil" sortable />
    <v-column field="tieneUsuario" header="Tiene usuario" sortable>
      <template #body="{ data }: { data: IEmpleado }">
        <EstadoPunto :valor="data.tieneUsuario" />
      </template>
    </v-column>
    <v-column field="verificado" header="Cuenta verificada" sortable>
      <template #body="{ data }: { data: IEmpleado }">
        <EstadoPunto :valor="data.verificado" />
      </template>
    </v-column>

    <v-column header="Acciones" :exportable="false">
      <template #body="{ data }: { data: IEmpleado }">
        <div class="flex gap-2 justify-center">
          <v-button
            icon="pi pi-pause-circle"
            severity="danger"
            size="small"
            @click="desactivarEmpleado(data)"
            :loading="desactivando || activando"
            v-tooltip.top="'Desactivar empleado'"
            v-if="data.activo && verificarPermiso('Empleados.Desactivar')"
          />
          <v-button
            icon="pi pi-play-circle"
            size="small"
            @click="activarUsuario(data)"
            :loading="activando || desactivando"
            v-tooltip.top="'Activar empleado'"
            v-if="!data.activo && verificarPermiso('Empleados.Activar')"
          />
          <router-link
            :to="{ name: 'jerarquia', params: { id: data.id } }"
            v-if="verificarPermiso('Empleados.Jerarquia')"
          >
            <v-button
              icon="pi pi-sitemap"
              severity="help"
              size="small"
              v-tooltip.top="'Jerarquía empleado'"
            />
          </router-link>
          <router-link
            :to="{ name: 'bitacora-empleado', params: { id: data.id } }"
            v-if="verificarPermiso('Empleados.Bitacora')"
          >
            <v-button
              icon="pi pi-list"
              severity="info"
              size="small"
              v-tooltip.top="'Bitácora empleado'"
            />
          </router-link>
          <router-link
            :to="{ name: 'kardex', params: { id: data.id } }"
            v-if="verificarPermiso('Empleados.Kardex.Ver')"
          >
            <v-button icon="pi pi-address-book" size="small" v-tooltip.top="'Kardex empleado'" />
          </router-link>
          <router-link
            :to="{ name: 'cursos-empleado', params: { id: data.id } }"
            v-if="verificarPermiso('Empleados.Ver')"
          >
            <v-button icon="pi pi-check" size="small" v-tooltip.top="'Cursos empleado'" />
          </router-link>
          <router-link
            :to="{ name: 'modificar-empleado', params: { id: data.id } }"
            v-if="verificarPermiso('Empleados.Modificar')"
          >
            <v-button
              icon="pi pi-pencil"
              severity="warn"
              size="small"
              v-tooltip.top="'Modificar empleado'"
            />
          </router-link>
          <v-button
            icon="pi pi-trash"
            severity="danger"
            size="small"
            @click="eliminar(data.id)"
            v-if="verificarPermiso('Empleados.Eliminar')"
          />
        </div>
      </template>
    </v-column>

    <template #footer> Numero de empleados: {{ empleados.length }} </template>
  </v-datatable>
</template>

<style scoped></style>
