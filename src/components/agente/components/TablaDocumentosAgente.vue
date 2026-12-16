<script setup lang="ts">
import { ref } from 'vue'
import type { FileUploadSelectEvent } from 'primevue'
import { mensajeWarning, pregunta } from '@/helper/mensajes'
import type { IDocumentosClase, TipoDocumento } from '../interfaces/documentos'
import useAccion from '../composables/useAccion'
import { deleteDocumento, subirInforme } from '../services/agente'
import { guardarPdf } from '../helpers/descargar'

const { datos } = defineProps<{ datos: IDocumentosClase }>()

type Alumno = IDocumentosClase['alumnos'][number]
const doc = (a: Alumno, tipo: TipoDocumento) => a.documentos.find((d) => d.tipo === tipo)

const quitar = useAccion('deleteDocumentoAgente', deleteDocumento, ['getDocumentosAgente'])
const eliminar = async (id: number, tipo: TipoDocumento) => {
  await pregunta(
    '¿Quitar el documento?',
    tipo === 'DC3' ? 'La persona quedará como NO ACREDITADA hasta que cargues su hoja otra vez.' : 'Se quitará el diploma de la persona.',
    'Aceptar',
    'Cancelar',
  )
  quitar.mutation.mutate(id)
}

const bajar = (a: Alumno, tipo: TipoDocumento) =>
  guardarPdf(
    `/${tipo === 'DC3' ? 'constancia' : 'diploma'}-agente/${a.claseEmpleadoId}`,
    `${tipo === 'DC3' ? 'DC-3' : 'Diploma'} ${datos.clase.curso} ${a.nombre}`,
  )

// Informe final con listas de asistencia: se sube tal cual (no se separa ni se firma)
const informes = ref<File[]>([])
// Al terminar la subida se vuelve a crear el selector para que no quede el nombre del archivo ya subido
const selectorInforme = ref(0)
const subir = useAccion('subirInformeAgente', (f: File[]) => subirInforme(datos.clase.id, f), ['getDocumentosAgente'])
const elegirInforme = (e: FileUploadSelectEvent) => {
  const files: File[] = Array.isArray(e.files) ? e.files : [e.files]
  if (files.some((f) => !/\.pdf$/i.test(f.name))) return mensajeWarning('Solo se aceptan archivos PDF.')
  informes.value = files
}
const subirInformes = async () => {
  if (!informes.value.length) return mensajeWarning('Selecciona el PDF del informe final.')
  await pregunta('¿Subir el informe final?', 'Se agrega a los archivos de la capacitación.', 'Aceptar', 'Cancelar')
  subir.mutation.mutate(informes.value, {
    onSuccess: () => {
      informes.value = []
      selectorInforme.value++
    },
  })
}
</script>

<template>
  <v-fieldset legend="Participantes">
    <v-datatable :value="datos.alumnos" showGridlines size="small" class="p-datatable-sm" responsiveLayout="scroll" sortField="nombre" :sortOrder="1">
      <template #empty> No hay participantes inscritos. </template>
      <v-column field="idUsuario" header="Número" sortable :style="{ width: '110px' }" />
      <v-column field="nombre" header="Nombre" sortable />
      <v-column field="aprobado" header="Resultado" sortable :style="{ width: '140px' }">
        <template #body="{ data }">
          <v-tag
            v-if="datos.clase.calificada"
            class="w-full"
            :severity="data.aprobado ? 'success' : 'danger'"
            :value="data.aprobado ? 'Acreditado' : 'No acreditado'"
          />
          <span v-else>Sin DC-3 cargadas</span>
        </template>
      </v-column>
      <v-column header="DC-3" :style="{ width: '120px' }">
        <template #body="{ data }">
          <div class="flex gap-2 justify-center" v-if="doc(data, 'DC3')">
            <v-button icon="pi pi-download" size="small" @click="bajar(data, 'DC3')" v-tooltip.top="doc(data, 'DC3')!.firmado ? 'Firmada' : 'Sin firmas del portal'" />
            <v-button icon="pi pi-trash" severity="danger" size="small" text :loading="quitar.isPending.value" @click="eliminar(doc(data, 'DC3')!.id, 'DC3')" />
          </div>
          <span v-else>—</span>
        </template>
      </v-column>
      <v-column header="Diploma" :style="{ width: '120px' }">
        <template #body="{ data }">
          <div class="flex gap-2 justify-center" v-if="doc(data, 'DIPLOMA')">
            <v-button icon="pi pi-download" size="small" @click="bajar(data, 'DIPLOMA')" />
            <v-button icon="pi pi-trash" severity="danger" size="small" text :loading="quitar.isPending.value" @click="eliminar(doc(data, 'DIPLOMA')!.id, 'DIPLOMA')" />
          </div>
          <span v-else>—</span>
        </template>
      </v-column>
    </v-datatable>
  </v-fieldset>

  <v-fieldset legend="Informe final (con listas de asistencia)">
    <div class="flex flex-wrap gap-3 items-center">
      <v-tag :severity="datos.clase.archivos ? 'success' : 'warn'" :value="datos.clase.archivos ? 'La capacitación tiene archivos' : 'Sin archivos'" />
      <v-fileupload :key="selectorInforme" mode="basic" chooseLabel="Seleccionar PDF" accept=".pdf,application/pdf" :multiple="true" :auto="false" customUpload @select="elegirInforme($event)" />
      <v-button icon="pi pi-upload" label="Subir informe" size="small" :loading="subir.isPending.value" @click="subirInformes" />
      <router-link :to="{ name: 'archivos-clase', params: { id: datos.clase.id } }">
        <v-button icon="pi pi-folder-open" label="Ver archivos de la capacitación" size="small" text />
      </router-link>
    </div>
  </v-fieldset>

  <v-fieldset legend="Cargas del agente">
    <v-datatable :value="datos.cargas" showGridlines size="small" class="p-datatable-sm" responsiveLayout="scroll">
      <template #empty> Todavía no hay cargas. </template>
      <v-column field="createdAt" header="Fecha" sortable />
      <v-column field="tipo" header="Tipo" sortable>
        <template #body="{ data }">{{ data.tipo === 'DC3' ? 'DC-3' : 'Diploma' }}</template>
      </v-column>
      <v-column field="nombre" header="Archivo" />
      <v-column field="paginas" header="Hojas" />
      <v-column field="estado" header="Estado">
        <template #body="{ data }">
          <v-tag class="w-full" :severity="data.estado === 'CONFIRMADA' ? 'success' : 'warn'" :value="data.estado === 'CONFIRMADA' ? 'Confirmada' : 'En revisión'" />
        </template>
      </v-column>
      <v-column header="Original" :style="{ width: '90px' }">
        <template #body="{ data }">
          <div class="flex justify-center">
            <v-button icon="pi pi-download" size="small" text @click="guardarPdf(`/carga-agente/${data.id}/original`, `Original ${data.nombre.replace(/\.pdf$/i, '')}`)" />
          </div>
        </template>
      </v-column>
    </v-datatable>
  </v-fieldset>
</template>

<style scoped></style>
