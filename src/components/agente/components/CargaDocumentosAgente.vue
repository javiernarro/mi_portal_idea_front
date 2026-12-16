<script setup lang="ts">
// Carga de DC-3 o diplomas del agente (Javier, 15-dic-2026):
// 1) se sube el PDF con todas las hojas, o varios PDF (uno por persona; Javier, 16-dic-2026), 2) el portal propone a quién corresponde cada hoja (CURP, luego nombre),
// 3) se revisa y se confirma (opcional: firmar con las firmas de los representantes).
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import type { FileUploadSelectEvent } from 'primevue'
import { mensajeWarning, pregunta } from '@/helper/mensajes'
import useAccion from '../composables/useAccion'
import { analizarDocumentos, confirmarDocumentos, descartarCarga } from '../services/agente'
import type { IAnalisis, IAsignacion, IFirmaRepresentante, TipoDocumento } from '../interfaces/documentos'
import { contarHojas, dibujarPrimeraHoja } from '../helpers/primeraHoja'

const { claseId } = defineProps<{ claseId: number }>()

const MAX_MB = 15
const tipos = [
  { item: 'DC-3 del agente', value: 'DC3' },
  { item: 'Diploma', value: 'DIPLOMA' },
]
const tipo = ref<TipoDocumento>('DC3')
const MAX_ARCHIVOS = 60
// Archivos elegidos, en orden; al juntarse, las hojas de cada uno siguen a las del anterior
const archivos = ref<{ file: File; url: string; desde: number }[]>([])
const analisis = ref<IAnalisis | null>(null)
const eleccion = ref<Record<number, string>>({}) // pagina -> 'ce:ID' | 'in:ID' | ''
const firmar = ref(true)
const posiciones = ref<Record<'empresa' | 'empleados', { x: number; y: number } | null>>({ empresa: null, empleados: null })
const marcando = ref<'empresa' | 'empleados' | null>(null)
const lienzo = ref<HTMLCanvasElement | null>(null)

const liberar = () => {
  archivos.value.forEach((a) => URL.revokeObjectURL(a.url))
  archivos.value = []
}
onBeforeUnmount(liberar)

const seleccionar = (e: FileUploadSelectEvent) => {
  const files: File[] = Array.isArray(e.files) ? e.files : [e.files]
  if (files.length > MAX_ARCHIVOS) return mensajeWarning(`Son ${files.length} archivos; el máximo por carga es ${MAX_ARCHIVOS}.`)
  const noPdf = files.find((f) => !/\.pdf$/i.test(f.name) && f.type !== 'application/pdf')
  if (noPdf) return mensajeWarning(`"${noPdf.name}" no es PDF. Solo se aceptan archivos PDF.`)
  const grande = files.find((f) => f.size > MAX_MB * 1024 * 1024)
  if (grande) return mensajeWarning(`"${grande.name}" pasa de ${MAX_MB} MB.`)
  liberar()
  archivos.value = files.map((file) => ({ file, url: URL.createObjectURL(file), desde: 1 }))
}
const nombresArchivos = computed(() => archivos.value.map((a) => a.file.name).join(', '))

const leer = useAccion('analizarDocumentosAgente', analizarDocumentos, [], () => null)
const guardar = useAccion('confirmarDocumentosAgente', confirmarDocumentos, ['getDocumentosAgente', 'getDocumentosAgente'], (r) => r.mensaje)
const descartar = useAccion('descartarCargaAgente', descartarCarga, ['getDocumentosAgente'])

const analizar = () => {
  if (!archivos.value.length) return mensajeWarning('Selecciona el PDF del agente.')
  const fd = new FormData()
  archivos.value.forEach((a) => fd.append('file', a.file))
  fd.append('claseId', String(claseId))
  fd.append('tipo', tipo.value)
  leer.mutation.mutate(fd, {
    onSuccess: async (r) => {
      analisis.value = r
      // Con varios PDF, en qué hoja del conjunto empieza cada uno (para ver una hoja desde la revisión)
      let desde = 1
      for (const a of archivos.value) {
        a.desde = desde
        if (archivos.value.length > 1) desde += await contarHojas(a.file).catch(() => 1)
      }
      eleccion.value = Object.fromEntries(
        r.propuestas.map((p) => [p.pagina, p.claseEmpleadoId ? `ce:${p.claseEmpleadoId}` : p.fuera ? `in:${p.fuera.empleadoId}` : '']),
      )
      firmar.value = r.tipo === 'DC3' && r.firmas.some((f) => f.tieneFirma)
      posiciones.value = { empresa: null, empleados: null }
    },
  })
}

/** Opciones de persona para una hoja: los inscritos, la persona sugerida para inscribir y "sin asignar". */
const opciones = computed(() => {
  const a = analisis.value
  if (!a) return {} as Record<number, { item: string; value: string }[]>
  const base = a.alumnos.map((x) => ({ item: `${x.nombre}${x.idUsuario ? ` (${x.idUsuario})` : ''}`, value: `ce:${x.claseEmpleadoId}` }))
  return Object.fromEntries(
    a.propuestas.map((p) => [
      p.pagina,
      [
        { item: 'Sin asignar (descartar hoja)', value: '' },
        ...(p.fuera ? [{ item: `Inscribir y asignar: ${p.fuera.nombre}`, value: `in:${p.fuera.empleadoId}` }] : []),
        ...base,
      ],
    ]),
  )
})

const repetidas = computed(() => {
  const vistos = new Map<string, number>()
  Object.values(eleccion.value).forEach((v) => v && vistos.set(v, (vistos.get(v) ?? 0) + 1))
  return new Set([...vistos].filter(([, n]) => n > 1).map(([v]) => v))
})

const asignadas = computed(() => Object.values(eleccion.value).filter(Boolean).length)
// Inscritos sin hoja en esta carga. Quien ya tiene la suya de una carga anterior la conserva (no pierde
// el acreditado): solo quien no tiene ninguna queda como No acreditado.
const sinHojaEnCarga = computed(() => {
  const a = analisis.value
  if (!a) return []
  const usados = new Set(Object.values(eleccion.value))
  return a.alumnos.filter((x) => !usados.has(`ce:${x.claseEmpleadoId}`))
})
const sinHoja = computed(() => sinHojaEnCarga.value.filter((x) => !analisis.value?.yaTienen.includes(x.claseEmpleadoId)))
const conservan = computed(() => sinHojaEnCarga.value.length - sinHoja.value.length)

/** Representantes con firma cuyo nombre no se encontró en todas las hojas: se pide un clic en la primera hoja. */
const faltaPosicion = computed(() =>
  (analisis.value?.firmas ?? []).filter((f) => f.tieneFirma && f.hojasConNombre < (analisis.value?.paginas ?? 0)),
)

const marcar = async (rol: 'empresa' | 'empleados') => {
  marcando.value = rol
  await nextTick()
  const primero = archivos.value[0]?.file
  if (lienzo.value && primero && !lienzo.value.dataset.listo) {
    await dibujarPrimeraHoja(primero, lienzo.value)
    lienzo.value.dataset.listo = '1'
  }
}

const clicHoja = (e: MouseEvent) => {
  if (!marcando.value || !lienzo.value) return
  const r = lienzo.value.getBoundingClientRect()
  posiciones.value[marcando.value] = {
    x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
    y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
  }
  marcando.value = null
}

const verHoja = (pagina: number) => {
  const a = [...archivos.value].reverse().find((x) => x.desde <= pagina)
  if (a) window.open(`${a.url}#page=${pagina - a.desde + 1}`, '_blank', 'noopener')
}

const severidad = (c: string) => (c === 'CURP' ? 'success' : c === 'NOMBRE' ? 'warn' : 'danger')

const confirmar = async () => {
  const a = analisis.value
  if (!a) return
  if (!asignadas.value) return mensajeWarning('No asignaste ninguna hoja a una persona.')
  if (repetidas.value.size) return mensajeWarning('Una persona tiene más de una hoja. Corrige la asignación.')
  const texto =
    a.tipo === 'DC3'
      ? `Se guardarán ${asignadas.value} DC-3. ${sinHoja.value.length ? `${sinHoja.value.length} inscrito(s) sin DC-3 quedarán como NO ACREDITADOS. ` : ''}${conservan.value ? `${conservan.value} conservan la DC-3 de una carga anterior. ` : ''}`
      : `Se guardarán ${asignadas.value} diplomas. `
  await pregunta('¿Confirmas la asignación?', texto + 'Podrás corregirla después con otra carga.', 'Aceptar', 'Cancelar')
  const asignaciones: IAsignacion[] = Object.entries(eleccion.value)
    .filter(([, v]) => v)
    .map(([pagina, v]) => {
      const [t, id] = v.split(':')
      return t === 'ce' ? { pagina: +pagina, claseEmpleadoId: +id! } : { pagina: +pagina, inscribirEmpleadoId: +id! }
    })
  const pos = (rol: 'empresa' | 'empleados') => posiciones.value[rol]
  guardar.mutation.mutate(
    {
      claseId,
      cargaId: a.cargaId,
      firmar: a.tipo === 'DC3' && firmar.value,
      asignaciones,
      ...(pos('empresa') ? { empresaX: pos('empresa')!.x, empresaY: pos('empresa')!.y } : {}),
      ...(pos('empleados') ? { empleadosX: pos('empleados')!.x, empleadosY: pos('empleados')!.y } : {}),
    },
    {
      onSuccess: (r) => {
        if (r.hojasSinFirma?.length)
          mensajeWarning(`Estas hojas se guardaron sin alguna firma (no se encontró el nombre): ${r.hojasSinFirma.join(', ')}.`)
        reiniciar()
      },
    },
  )
}

const cancelarCarga = async () => {
  if (!analisis.value) return reiniciar()
  await pregunta('¿Descartar esta carga?', 'No se guardará ninguna hoja.', 'Aceptar', 'Cancelar')
  descartar.mutation.mutate(analisis.value.cargaId, { onSuccess: reiniciar })
}

const reiniciar = () => {
  analisis.value = null
  eleccion.value = {}
  liberar()
}

const textoFirma = (f: IFirmaRepresentante, paginas: number) =>
  !f.nombre
    ? 'La capacitación no tiene este representante.'
    : !f.tieneFirma
      ? 'No tiene firma (PNG) registrada en su ficha de empleado.'
      : `Nombre encontrado en ${f.hojasConNombre} de ${paginas} hojas.`
</script>

<template>
  <v-fieldset legend="Cargar DC-3 o diplomas del agente">
    <div v-if="!analisis" class="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
      <div>
        <label>Tipo de documento</label>
        <v-select fluid :options="tipos" optionLabel="item" optionValue="value" v-model="tipo" />
      </div>
      <div class="md:col-span-2">
        <v-fileupload
          mode="basic"
          :multiple="true"
          chooseLabel="Seleccionar PDF"
          accept=".pdf,application/pdf"
          :auto="false"
          customUpload
          @select="seleccionar($event)"
        />
        <small>
          Un PDF con todas las hojas, o varios PDF (por ejemplo, uno por persona), máximo {{ MAX_MB }} MB cada uno.
          <template v-if="archivos.length > 1"><br /><b>{{ archivos.length }} PDF:</b> {{ nombresArchivos }}</template>
          <template v-else> {{ nombresArchivos }}</template>
        </small>
      </div>
      <div class="md:col-span-3 flex justify-end">
        <v-button icon="pi pi-search" label="Leer PDF" size="small" :loading="leer.isPending.value" @click="analizar" />
      </div>
    </div>

    <div v-else class="grid grid-cols-1 gap-3">
      <div class="flex flex-wrap gap-3 items-center">
        <v-tag :value="analisis.tipo === 'DC3' ? 'DC-3' : 'Diploma'" />
        <span>
          {{ analisis.paginas }} hojas · {{ asignadas }} asignadas · {{ sinHoja.length }} inscrito(s) sin hoja
          <template v-if="conservan"> · {{ conservan }} conservan la de una carga anterior</template>
        </span>
      </div>

      <div v-if="analisis.aviso" class="text-red-500 font-bold">
        <i class="pi pi-exclamation-triangle mr-2" />{{ analisis.aviso }}
      </div>

      <div v-if="analisis.tipo === 'DC3'" class="grid grid-cols-1 gap-2">
        <div class="flex items-center gap-2">
          <v-checkbox v-model="firmar" binary inputId="firmar" :disabled="!analisis.firmas.some((f) => f.tieneFirma)" />
          <label for="firmar">Firmar con las firmas de los representantes</label>
        </div>
        <ul class="list-disc ml-6" v-if="firmar">
          <li v-for="f in analisis.firmas" :key="f.rol">
            <b>{{ f.titulo }}:</b> {{ f.nombre ?? '—' }}. {{ textoFirma(f, analisis.paginas) }}
            <template v-if="f.tieneFirma && f.hojasConNombre < analisis.paginas">
              <v-button
                :label="posiciones[f.rol] ? 'Posición indicada (cambiar)' : 'Indicar posición en la primera hoja'"
                size="small"
                text
                icon="pi pi-map-marker"
                @click="marcar(f.rol)"
              />
            </template>
          </li>
        </ul>
        <div v-if="marcando" class="grid gap-2">
          <span>Da clic en la primera hoja donde debe quedar el centro de la firma de <b>{{ analisis.firmas.find((f) => f.rol === marcando)?.nombre }}</b>.</span>
          <canvas ref="lienzo" class="border cursor-crosshair max-w-full" @click="clicHoja" />
        </div>
        <small v-if="firmar && faltaPosicion.length">
          En las hojas donde no se encuentra el nombre se usa la posición indicada; si no la indicas, esas hojas se guardan sin esa firma.
        </small>
      </div>

      <v-datatable :value="analisis.propuestas" showGridlines size="small" class="p-datatable-sm" responsiveLayout="scroll">
        <v-column field="pagina" header="Hoja" sortable :style="{ width: '70px' }" />
        <v-column field="nombreLeido" header="Nombre en la hoja" sortable />
        <v-column field="curpLeida" header="CURP en la hoja" />
        <v-column field="coincidencia" header="Coincide por" sortable :style="{ width: '110px' }">
          <template #body="{ data }">
            <v-tag
              class="w-full"
              :severity="data.fuera ? 'info' : severidad(data.coincidencia)"
              :value="data.fuera ? 'Por inscribir' : data.coincidencia === 'NINGUNA' ? 'Sin coincidencia' : data.coincidencia"
            />
          </template>
        </v-column>
        <v-column header="Persona" :style="{ minWidth: '280px' }">
          <template #body="{ data }">
            <v-select
              fluid
              filter
              :options="opciones[data.pagina]"
              optionLabel="item"
              optionValue="value"
              v-model="eleccion[data.pagina]"
              :invalid="!!eleccion[data.pagina] && repetidas.has(eleccion[data.pagina]!)"
            />
          </template>
        </v-column>
        <v-column header="Avisos" :style="{ minWidth: '260px' }">
          <template #body="{ data }">
            <div v-for="(a, i) in data.avisos" :key="i" class="text-orange-500">{{ a }}</div>
          </template>
        </v-column>
        <v-column :style="{ width: '60px' }">
          <template #body="{ data }">
            <v-button icon="pi pi-eye" size="small" text @click="verHoja(data.pagina)" />
          </template>
        </v-column>
      </v-datatable>

      <div v-if="sinHoja.length && analisis.tipo === 'DC3'">
        <b>Inscritos sin DC-3 (quedarán como No acreditados):</b>
        {{ sinHoja.map((x) => x.nombre).join(', ') }}
      </div>

      <div class="flex justify-end gap-3">
        <v-button icon="pi pi-times" label="Descartar" severity="danger" size="small" text :loading="descartar.isPending.value" @click="cancelarCarga" />
        <v-button icon="pi pi-save" label="Confirmar y guardar" size="small" :disabled="!asignadas" :loading="guardar.isPending.value" @click="confirmar" />
      </div>
    </div>
  </v-fieldset>
</template>

<style scoped></style>
