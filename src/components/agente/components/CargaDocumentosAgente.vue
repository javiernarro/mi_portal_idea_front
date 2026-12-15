<script setup lang="ts">
// Carga de DC-3 o diplomas del agente (Javier, 15-dic-2026):
// 1) se sube el PDF con todas las hojas, 2) el portal propone a quién corresponde cada hoja (CURP, luego nombre),
// 3) se revisa y se confirma (opcional: firmar con las firmas de los representantes).
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import type { FileUploadSelectEvent } from 'primevue'
import { mensajeWarning, pregunta } from '@/helper/mensajes'
import useAccion from '../composables/useAccion'
import { analizarDocumentos, confirmarDocumentos, descartarCarga } from '../services/agente'
import type { IAnalisis, IAsignacion, IFirmaRepresentante, TipoDocumento } from '../interfaces/documentos'
import { dibujarPrimeraHoja } from '../helpers/primeraHoja'

const { claseId } = defineProps<{ claseId: number }>()

const MAX_MB = 15
const tipos = [
  { item: 'DC-3 del agente', value: 'DC3' },
  { item: 'Diploma', value: 'DIPLOMA' },
]
const tipo = ref<TipoDocumento>('DC3')
const archivo = ref<File | null>(null)
const urlArchivo = ref<string | null>(null)
const analisis = ref<IAnalisis | null>(null)
const eleccion = ref<Record<number, string>>({}) // pagina -> 'ce:ID' | 'in:ID' | ''
const firmar = ref(true)
const posiciones = ref<Record<'empresa' | 'empleados', { x: number; y: number } | null>>({ empresa: null, empleados: null })
const marcando = ref<'empresa' | 'empleados' | null>(null)
const lienzo = ref<HTMLCanvasElement | null>(null)

const liberar = () => {
  if (urlArchivo.value) URL.revokeObjectURL(urlArchivo.value)
  urlArchivo.value = null
}
onBeforeUnmount(liberar)

const seleccionar = (e: FileUploadSelectEvent) => {
  const files: File[] = Array.isArray(e.files) ? e.files : [e.files]
  const f = files[files.length - 1] ?? null
  if (f && !/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') {
    mensajeWarning('Solo se aceptan archivos PDF.')
    return
  }
  if (f && f.size > MAX_MB * 1024 * 1024) {
    mensajeWarning(`El archivo pasa de ${MAX_MB} MB.`)
    return
  }
  archivo.value = f
  liberar()
  if (f) urlArchivo.value = URL.createObjectURL(f)
}

const leer = useAccion('analizarDocumentosAgente', analizarDocumentos, [], () => null)
const guardar = useAccion('confirmarDocumentosAgente', confirmarDocumentos, ['getDocumentosAgente', 'getDocumentosAgente'], (r) => r.mensaje)
const descartar = useAccion('descartarCargaAgente', descartarCarga, ['getDocumentosAgente'])

const analizar = () => {
  if (!archivo.value) return mensajeWarning('Selecciona el PDF del agente.')
  const fd = new FormData()
  fd.append('file', archivo.value)
  fd.append('claseId', String(claseId))
  fd.append('tipo', tipo.value)
  leer.mutation.mutate(fd, {
    onSuccess: (r) => {
      analisis.value = r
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
const sinHoja = computed(() => {
  const a = analisis.value
  if (!a) return []
  const usados = new Set(Object.values(eleccion.value))
  return a.alumnos.filter((x) => !usados.has(`ce:${x.claseEmpleadoId}`))
})

/** Representantes con firma cuyo nombre no se encontró en todas las hojas: se pide un clic en la primera hoja. */
const faltaPosicion = computed(() =>
  (analisis.value?.firmas ?? []).filter((f) => f.tieneFirma && f.hojasConNombre < (analisis.value?.paginas ?? 0)),
)

const marcar = async (rol: 'empresa' | 'empleados') => {
  marcando.value = rol
  await nextTick()
  if (lienzo.value && archivo.value && !lienzo.value.dataset.listo) {
    await dibujarPrimeraHoja(archivo.value, lienzo.value)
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
  if (urlArchivo.value) window.open(`${urlArchivo.value}#page=${pagina}`, '_blank', 'noopener')
}

const severidad = (c: string) => (c === 'CURP' ? 'success' : c === 'NOMBRE' ? 'warn' : 'danger')

const confirmar = async () => {
  const a = analisis.value
  if (!a) return
  if (repetidas.value.size) return mensajeWarning('Una persona tiene más de una hoja. Corrige la asignación.')
  const texto =
    a.tipo === 'DC3'
      ? `Se guardarán ${asignadas.value} DC-3. ${sinHoja.value.length ? `${sinHoja.value.length} inscrito(s) sin hoja quedarán como NO ACREDITADOS. ` : ''}`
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
  archivo.value = null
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
          chooseLabel="Seleccionar PDF"
          accept=".pdf,application/pdf"
          :auto="false"
          customUpload
          @select="seleccionar($event)"
        />
        <small>Un solo PDF con todas las hojas (máximo {{ MAX_MB }} MB). {{ archivo?.name }}</small>
      </div>
      <div class="md:col-span-3 flex justify-end">
        <v-button icon="pi pi-search" label="Leer PDF" size="small" :loading="leer.isPending.value" @click="analizar" />
      </div>
    </div>

    <div v-else class="grid grid-cols-1 gap-3">
      <div class="flex flex-wrap gap-3 items-center">
        <v-tag :value="analisis.tipo === 'DC3' ? 'DC-3' : 'Diploma'" />
        <span>{{ analisis.paginas }} hojas · {{ asignadas }} asignadas · {{ sinHoja.length }} inscrito(s) sin hoja</span>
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
        <b>Inscritos sin hoja (quedarán como No acreditados):</b>
        {{ sinHoja.map((x) => x.nombre).join(', ') }}
      </div>

      <div class="flex justify-end gap-3">
        <v-button icon="pi pi-times" label="Descartar" severity="danger" size="small" text :loading="descartar.isPending.value" @click="cancelarCarga" />
        <v-button icon="pi pi-save" label="Confirmar y guardar" size="small" :loading="guardar.isPending.value" @click="confirmar" />
      </div>
    </div>
  </v-fieldset>
</template>

<style scoped></style>
