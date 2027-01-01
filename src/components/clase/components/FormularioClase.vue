<script setup lang="ts">
import useAreasTematicasPorNombre from '@/components/areaTematica/composables/useAreasTematicasPorNombre'
import type { IAreaTematica } from '@/components/areaTematica/interfaces/area_tematica'
import useCursosPorNombre from '@/components/curso/composables/useCursosPorNombre'
import type { ICurso } from '@/components/curso/interfaces/curso'
import BusquedaEmpleados from '@/components/empleado/components/BusquedaEmpleados.vue'
import type { IEmpleado } from '@/components/empleado/interfaces/empleado'
import useEmpresasPorNombre from '@/components/empresa/composables/useEmpresasPorNombre'
import type { IEmpresa } from '@/components/empresa/interfaces/empresa'
import useModelosPorNombre from '@/components/modelo/composables/useModelosPorNombre'
import useOcupacionesPorNombre from '@/components/ocupacion/composables/useOcupacionesPorNombre'
import type { IOcupacion } from '@/components/ocupacion/interfaces/ocupacion'
import useOrdenes from '@/components/orden/composables/useOrdenes'
import useUbicaciones from '@/components/ubicacion/composables/useUbicaciones'
import useDatos from '@/composables/useDatos'
import { formatearNombre } from '@/helper/formatearNombre'
import { parseLocalDate } from '@/helper/parseLocalDate'
import moment from 'moment'
import { ErrorMessage, Field, useForm } from 'vee-validate'
import { computed, onMounted, ref, watch } from 'vue'
import { VALORES_INICIALES_CLASE as INICIAL } from '../helpers/valoresIniciales'
import { getEmpleado } from '@/components/empleado/services/empleado'
import { schema } from '../helpers/schema'
import type { IClase } from '../interfaces/clase'
import type { Props } from '../interfaces/props'
import { verificarPermiso } from '@/guards/verificarPermiso'
import { useAgentesActivos } from '@/components/agente/composables/useAgentes'

const { clase, guardar, ver } = defineProps<Props>()
const puedeGuardar = computed(
  () => (clase?.estatus === 'pendiente' || clase?.estatus === undefined) && ver === false,
)
const { empresas, buscarEmpresa } = useEmpresasPorNombre()
const { tipoClase, tipoCurso, tieneOrden, division } = useDatos()
const { ubicaciones } = useUbicaciones()
const { cursos, buscarCurso } = useCursosPorNombre()
const { ocupaciones, buscarOcupacion } = useOcupacionesPorNombre()
const { areasTematicas, buscarAreaTematica } = useAreasTematicasPorNombre()
const { ordenes, estatus } = useOrdenes()
const { modelos, buscarModelo } = useModelosPorNombre()

// Agentes capacitadores externos (Javier, 15-dic-2026): solo quien carga sus documentos elige el agente
const puedeElegirAgente = verificarPermiso('Clases.Cargar.DocumentosAgente')
// Javier, 16-dic-2026: los demás ven quién impartió la capacitación (solo lectura) si su perfil tiene "Clases.Ver.Agente"
const soloVerAgente = !puedeElegirAgente && verificarPermiso('Clases.Ver.Agente')
const impartidaPor = computed(() => clase?.agente?.razonSocial ?? 'KOMATSU MAQUINARIAS MEXICO')
const { data: agentesActivos } = useAgentesActivos(puedeElegirAgente)
// PrimeVue no muestra una opción cuyo valor es null: KMex usa 0 en pantalla y se guarda como null
const AGENTE_KMEX = 0
const opcionesAgente = computed(() => [
  { item: 'KOMATSU MAQUINARIAS MEXICO', value: AGENTE_KMEX },
  ...(agentesActivos.value ?? []).map((a) => ({ item: a.razonSocial, value: a.id })),
  // Si la capacitación ya tiene un agente que hoy está desactivado, se sigue mostrando
  ...(clase?.agenteId && !(agentesActivos.value ?? []).some((a) => a.id === clase.agenteId)
    ? [{ item: clase.agente?.razonSocial ?? `Agente #${clase.agenteId}`, value: clase.agenteId }]
    : []),
])

estatus.value = clase?.estatus === undefined ? 'Liberada' : 'Cerrada'

// Normaliza cualquier valor de hora a "HH:mm" (acepta Date, "H:mm", "HH:mm:ss" y formatos de moment)
const normalizarHora = (valor: unknown, horasExtra = 0): string => {
  if (!valor) return moment().add(horasExtra, 'hour').format('HH:mm')
  if (valor instanceof Date) {
    if (isNaN(valor.getTime())) return moment().add(horasExtra, 'hour').format('HH:mm')
    const h = String(valor.getHours()).padStart(2, '0')
    const m = String(valor.getMinutes()).padStart(2, '0')
    return `${h}:${m}`
  }
  if (typeof valor === 'string') {
    const texto = valor.trim()
    if (/^\d{1,2}:\d{2}$/.test(texto)) {
      const partes = texto.split(':')
      return `${partes[0]!.padStart(2, '0')}:${partes[1]}`
    }
    if (/^\d{1,2}:\d{2}:\d{2}$/.test(texto)) {
      const partes = texto.split(':')
      return `${partes[0]!.padStart(2, '0')}:${partes[1]}`
    }
  }
  const fecha = moment(valor as string, [
    'HH:mm',
    'HH:mm:ss',
    'h:mm A',
    'h:mm a',
    'hh:mm A',
    'hh:mm a',
    'YYYY-MM-DD HH:mm:ss',
    moment.ISO_8601,
  ])
  return fecha.isValid() ? fecha.format('HH:mm') : moment().add(horasExtra, 'hour').format('HH:mm')
}

// Normaliza cualquier valor de fecha a "YYYY-MM-DD"
const normalizarFecha = (valor: unknown): string => {
  if (!valor) return moment().format('YYYY-MM-DD')
  if (valor instanceof Date) {
    if (isNaN(valor.getTime())) return moment().format('YYYY-MM-DD')
    const y = valor.getFullYear()
    const m = String(valor.getMonth() + 1).padStart(2, '0')
    const d = String(valor.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  const texto = String(valor).trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto
  const fecha = moment(texto, [
    'YYYY-MM-DD',
    'DD/MM/YYYY',
    'DD-MM-YYYY',
    'YYYY/MM/DD',
    moment.ISO_8601,
  ])
  return fecha.isValid() ? fecha.format('YYYY-MM-DD') : moment().format('YYYY-MM-DD')
}

const initialValues = computed(() => {
  return clase
    ? {
        ...schema.getDefault(),
        ...clase,
        fechaInicio: parseLocalDate(clase.fechaInicio),
        horaInicio: normalizarHora(clase.horaInicio, 1),
        fechaFinalizacion: parseLocalDate(clase.fechaFinalizacion),
        horaFinalizacion: normalizarHora(clase.horaFinalizacion, 2),
        cursoId: clase.cursoId,
        representanteEmpresaId: clase.representanteEmpresaId,
        representanteEmpleadosId: clase.representanteEmpleadosId,
      }
    : {
        ...schema.getDefault(),
        // Javier 9-dic-2026: Crear capacitación abre ya llenado con lo más común en capacitaciones internas
        empresaId: INICIAL.empresa.id,
        division: INICIAL.division,
        tipo_curso: INICIAL.tipoCapacitacion,
        tipo_clase: INICIAL.modalidad,
        ubicacionId: INICIAL.ubicacion.id,
        ocupacionId: INICIAL.ocupacion.id,
        areaTematicaId: INICIAL.areaTematica.id,
        representanteEmpresaId: INICIAL.representanteEmpresa.id,
        representanteEmpleadosId: INICIAL.representanteEmpleados.id,
        fechaInicio: new Date(),
        horaInicio: moment().add(1, 'hour').format('HH:mm'),
        fechaFinalizacion: new Date(),
        horaFinalizacion: moment().add(2, 'hour').format('HH:mm'),
        instructores: [],
        alumnos: [],
      }
})

const { handleSubmit, values, setFieldValue } = useForm<IClase>({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialValues: initialValues.value as any,
  validationSchema: schema,
})

// Javier 16-dic-2026: si el curso es de Almacén, la División es Almacén y no se cambia; Almacén solo con esos cursos
// (al abrir una capacitación guardada se toma de su curso o de su División; al elegir otro curso, de ese curso)
const cursoElegidoAlmacen = ref<boolean | null>(null)
const cursoAlmacen = computed(
  () =>
    cursoElegidoAlmacen.value ??
    (clase?.curso?.division === 'almacen' || values.division === 'almacen'),
)
const opcionesDivision = computed(() =>
  cursoAlmacen.value ? [{ item: 'Almacén', value: 'almacen' }] : division.value,
)
const elegirCursoDivision = (curso: ICurso) => {
  cursoElegidoAlmacen.value = curso.division === 'almacen'
  if (cursoElegidoAlmacen.value) setFieldValue('division', 'almacen')
  else if (values.division === 'almacen') setFieldValue('division', 'servicios')
}

const horaAMinutos = (valor: unknown): number | null => {
  if (!valor) return null
  if (valor instanceof Date) return valor.getHours() * 60 + valor.getMinutes()
  const partes = String(valor).trim().split(':')
  if (partes.length >= 2) {
    const h = parseInt(partes[0]!, 10)
    const m = parseInt(partes[1]!, 10)
    if (!isNaN(h) && !isNaN(m)) return h * 60 + m
  }
  return null
}

// Duración = días de la clase × horas por día
const calcularDuracion = () => {
  if (
    !values.fechaInicio ||
    !values.horaInicio ||
    !values.fechaFinalizacion ||
    !values.horaFinalizacion
  )
    return
  const inicio = moment(values.fechaInicio).startOf('day')
  const dias = moment(values.fechaFinalizacion).startOf('day').diff(inicio, 'days') + 1
  if (dias <= 0) {
    setFieldValue('duracion', '0h 0m')
    return
  }
  const minInicio = horaAMinutos(values.horaInicio)
  const minFin = horaAMinutos(values.horaFinalizacion)
  if (minInicio === null || minFin === null) return
  const minutosPorDia = minFin - minInicio
  if (minutosPorDia <= 0) {
    setFieldValue('duracion', '0h 0m')
    return
  }
  const total = dias * minutosPorDia
  const horas = Math.floor(total / 60)
  const minutos = total % 60
  setFieldValue('duracion', `${horas}h ${minutos}m`)
}

watch(
  [
    () => values.fechaInicio,
    () => values.horaInicio,
    () => values.fechaFinalizacion,
    () => values.horaFinalizacion,
  ],
  () => {
    calcularDuracion()
  },
  { deep: true },
)

// Texto que muestra cada buscador: el de la capacitación al modificar, o el valor inicial al crear
const nombreEmpresa = ref<string>(
  clase ? (clase.empresa?.razonSocial ?? '') : INICIAL.empresa.nombre,
)
const nombreOcupacion = ref<string>(
  clase ? (clase.ocupacion?.nombre ?? '') : INICIAL.ocupacion.nombre,
)
const nombreAreaTematica = ref<string>(
  clase ? (clase.areaTematica?.nombre ?? '') : INICIAL.areaTematica.nombre,
)
const nombreRepresentanteEmpresa = ref<string>(
  clase ? formatearNombre(clase.representanteEmpresa!) : '',
)
const nombreRepresentanteEmpleados = ref<string>(
  clase ? formatearNombre(clase.representanteEmpleados!) : '',
)

// Nombres de los representantes por defecto: se piden a la API (con sesión) en lugar de estar escritos aquí
const nombreDe = async (id: number) => {
  try {
    return formatearNombre(await getEmpleado(id))
  } catch {
    return ''
  }
}
const ponerRepresentantesIniciales = async () => {
  const [empresa, empleados] = await Promise.all([
    nombreDe(INICIAL.representanteEmpresa.id),
    nombreDe(INICIAL.representanteEmpleados.id),
  ])
  if (values.representanteEmpresaId === INICIAL.representanteEmpresa.id)
    nombreRepresentanteEmpresa.value = empresa
  if (values.representanteEmpleadosId === INICIAL.representanteEmpleados.id)
    nombreRepresentanteEmpleados.value = empleados
}
if (!clase) void ponerRepresentantesIniciales()

const seleccionarRepresentanteEmpresa = (empleado: IEmpleado) => {
  setFieldValue('representanteEmpresaId', empleado.id)
  nombreRepresentanteEmpresa.value = formatearNombre(empleado)
}

const seleccionarRepresentanteEmpleados = (empleado: IEmpleado) => {
  setFieldValue('representanteEmpleadosId', empleado.id)
  nombreRepresentanteEmpleados.value = formatearNombre(empleado)
}

// Javier 9-dic-2026: si la empresa es KOMATSU MAQUINARIAS MEXICO, los representantes son Alan y Hugo
const seleccionarEmpresa = (empresa: IEmpresa) => {
  setFieldValue('empresaId', empresa.id)
  nombreEmpresa.value = empresa.razonSocial
  if (empresa.id === INICIAL.empresa.id) {
    setFieldValue('representanteEmpresaId', INICIAL.representanteEmpresa.id)
    setFieldValue('representanteEmpleadosId', INICIAL.representanteEmpleados.id)
    void ponerRepresentantesIniciales()
  }
}

// Javier 9-dic-2026: al marcar que tiene orden de trabajo, el área temática es 1000 PRODUCCION GENERAL
watch(
  () => values.tieneOrden,
  (conOrden, antes) => {
    if (conOrden && antes === false) {
      setFieldValue('areaTematicaId', INICIAL.areaTematica.id)
      nombreAreaTematica.value = INICIAL.areaTematica.nombre
    }
  },
)

const submit = handleSubmit((values: IClase) => {
  const datos = {
    ...values,
    fechaInicio: normalizarFecha(values.fechaInicio),
    fechaFinalizacion: normalizarFecha(values.fechaFinalizacion),
    horaInicio: normalizarHora(values.horaInicio, 1),
    horaFinalizacion: normalizarHora(values.horaFinalizacion, 2),
  } as Record<string, unknown>
  // Sin el permiso no se manda el agente (el servidor lo rechazaría); se conserva el que tenga la capacitación
  if (!puedeElegirAgente) delete datos.agenteId
  else datos.agenteId = values.agenteId || null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  guardar?.(datos as any)
})

onMounted(() => {
  calcularDuracion()
})
</script>

<template>
  <form
    @submit="submit"
    :initial-values="initialValues"
    :validation-schema="schema"
    class="grid grid-cols-1 gap-5"
  >
    <section class="seccion-form">
      <h3 class="seccion-form-titulo">Orden y empresa</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3">
        <Field name="tieneOrden" v-slot="{ field, meta, errors }">
          <div>
            <label for="tieneOrden">¿Tiene orden de trabajo?</label>
            <v-select
              fluid
              optionLabel="item"
              optionValue="value"
              :options="tieneOrden"
              :modelValue="field.value"
              @update:modelValue="field.onChange"
              :invalid="meta.touched && errors.length > 0"
              :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
            />
            <ErrorMessage name="tieneOrden" class="text-red-500" />
          </div>
        </Field>

        <Field name="ordenId" v-slot="{ field, meta, errors }" v-if="values.tieneOrden">
          <div>
            <label for="ordenId">Orden</label>
            <v-select
              fluid
              filter
              :options="ordenes"
              :modelValue="field.value"
              optionLabel="referencia"
              optionValue="id"
              @update:modelValue="field.onChange"
              :invalid="meta.touched && errors.length > 0"
              :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
            />
            <ErrorMessage name="ordenId" class="text-red-500" />
          </div>
        </Field>

        <Field name="empresaId" v-slot="{ meta, errors }">
          <div>
            <label for="empresaId">Empresa</label>
            <v-autocomplete
              fluid
              :modelValue="nombreEmpresa"
              :suggestions="empresas"
              @complete="buscarEmpresa"
              optionLabel="razonSocial"
              @update:modelValue="
                (empresa: IEmpresa | string) => {
                  if (typeof empresa === 'object' && empresa) seleccionarEmpresa(empresa)
                  else nombreEmpresa = empresa ?? ''
                }
              "
              :invalid="meta.touched && errors.length > 0"
              :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
            />
            <ErrorMessage name="empresaId" class="text-red-500" />
          </div>
        </Field>

        <Field name="agenteId" v-slot="{ field, meta, errors }" v-if="puedeElegirAgente">
          <div>
            <label for="agenteId">Impartida por (agente capacitador)</label>
            <v-select
              fluid
              :options="opcionesAgente"
              optionLabel="item"
              optionValue="value"
              :modelValue="field.value ?? AGENTE_KMEX"
              :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
              @update:modelValue="(v: number | null) => field.onChange(v || null)"
              :invalid="meta.touched && errors.length > 0"
            />
            <small v-if="values.agenteId">
              Los instructores deben ser del agente. No se califica: se cargan sus DC-3 al terminar.
            </small>
            <ErrorMessage name="agenteId" class="text-red-500" />
          </div>
        </Field>

        <div v-if="soloVerAgente && clase">
          <label for="impartidaPor">Impartida por (agente capacitador)</label>
          <v-inputtext id="impartidaPor" fluid :modelValue="impartidaPor" disabled />
        </div>
      </div>
    </section>

    <section class="seccion-form">
      <h3 class="seccion-form-titulo">Fechas y horario</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3">
        <div class="contents">
          <Field name="fechaInicio" v-slot="{ field, meta, errors }">
            <div>
              <label for="fechaInicio">Fecha de inicio</label>
              <v-datepicker
                fluid
                showIcon
                dateFormat="dd/mm/yy"
                :modelValue="field.value"
                @update:modelValue="field.onChange"
                v-on:value-change="calcularDuracion"
                :invalid="meta.touched && errors.length > 0"
                :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
              />
              <!-- :minDate="values.fechaInicio" -->
              <ErrorMessage name="fechaInicio" class="text-red-500" />
            </div>
          </Field>

          <Field name="horaInicio" v-slot="{ field, meta, errors }">
            <div>
              <label for="horaInicio">Hora de inicio</label>
              <v-inputtext
                id="horaInicio"
                type="time"
                fluid
                :modelValue="field.value"
                @update:modelValue="field.onChange"
                :invalid="meta.touched && errors.length > 0"
                :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
              />
              <ErrorMessage name="horaInicio" class="text-red-500" />
            </div>
          </Field>

          <Field name="fechaFinalizacion" v-slot="{ field, meta, errors }">
            <div>
              <label for="fechaFinalizacion">Fecha de finalización</label>
              <v-datepicker
                id="fechaFinalizacion"
                fluid
                showIcon
                dateFormat="dd/mm/yy"
                :modelValue="field.value"
                @update:modelValue="field.onChange"
                v-on:value-change="calcularDuracion"
                :invalid="meta.touched && errors.length > 0"
                :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
              />
              <!-- :minDate="values.fechaInicio" -->
              <ErrorMessage name="fechaFinalizacion" class="text-red-500" />
            </div>
          </Field>

          <Field name="horaFinalizacion" v-slot="{ field, meta, errors }">
            <div>
              <label for="horaFinalizacion">Hora de finalización</label>
              <v-inputtext
                id="horaFinalizacion"
                type="time"
                fluid
                :modelValue="field.value"
                @update:modelValue="field.onChange"
                :invalid="meta.touched && errors.length > 0"
                :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
              />
              <ErrorMessage name="horaFinalizacion" class="text-red-500" />
            </div>
          </Field>

          <Field name="duracion" v-slot="{ field, meta, errors }">
            <div>
              <label for="duracion">Duración</label>
              <v-inputtext
                fluid
                :modelValue="field.value"
                @update:modelValue="field.onChange"
                :invalid="meta.touched && errors.length > 0"
                :disabled="true"
              />
              <ErrorMessage name="duracion" class="text-red-500" />
            </div>
          </Field>

          <!-- Javier 9-dic-2026: División (EMS o Servicios). 16-dic-2026: Almacén la pone el curso -->
          <Field name="division" v-slot="{ field, meta, errors }">
            <div>
              <label for="division">División</label>
              <v-select
                fluid
                optionLabel="item"
                optionValue="value"
                :options="opcionesDivision"
                :modelValue="field.value"
                @update:modelValue="field.onChange"
                :invalid="meta.touched && errors.length > 0"
                :disabled="
                  cursoAlmacen || clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'
                "
              />
              <ErrorMessage name="division" class="text-red-500" />
            </div>
          </Field>
        </div>
      </div>
    </section>

    <section class="seccion-form">
      <h3 class="seccion-form-titulo">Curso y cupo</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3">
        <Field name="tipo_clase" v-slot="{ field, meta, errors }">
          <div>
            <label for="tipo_clase">Modalidad de capacitación</label>
            <v-select
              fluid
              optionLabel="item"
              optionValue="value"
              :options="tipoClase"
              :modelValue="field.value"
              @update:modelValue="field.onChange"
              :invalid="meta.touched && errors.length > 0"
              :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
            />
            <ErrorMessage name="tipo_clase" class="text-red-500" />
          </div>
        </Field>

        <Field name="tipo_curso" v-slot="{ field, meta, errors }">
          <div>
            <label for="tipo_curso">Tipo de capacitación</label>
            <v-select
              fluid
              optionLabel="item"
              optionValue="value"
              :options="tipoCurso"
              :modelValue="field.value"
              @update:modelValue="field.onChange"
              :invalid="meta.touched && errors.length > 0"
              :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
            />
            <ErrorMessage name="tipo_curso" class="text-red-500" />
          </div>
        </Field>

        <!-- numero de alumnos -->
        <div class="contents">
          <Field name="minimoAlumnos" v-slot="{ field, meta, errors }">
            <div>
              <label for="minimoAlumnos">Mínimo de alumnos</label>
              <v-inputtext
                fluid
                :modelValue="field.value"
                @update:modelValue="field.onChange"
                :invalid="meta.touched && errors.length > 0"
                :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
              />
              <ErrorMessage name="minimoAlumnos" class="text-red-500" />
            </div>
          </Field>

          <Field name="maximoAlumnos" v-slot="{ field, meta, errors }">
            <div>
              <label for="maximoAlumnos">Máximo de alumnos</label>
              <v-inputtext
                fluid
                :modelValue="field.value"
                @update:modelValue="field.onChange"
                :invalid="meta.touched && errors.length > 0"
                :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
              />
              <ErrorMessage name="maximoAlumnos" class="text-red-500" />
            </div>
          </Field>
        </div>
        <!-- numero de alumnos -->

        <div class="contents">
          <Field name="cursoId" v-slot="{ meta, errors }">
            <div>
              <label for="cursoId">Curso</label>
              <v-autocomplete
                fluid
                :modelValue="clase?.curso.nombre"
                :suggestions="cursos"
                @complete="buscarCurso"
                optionLabel="nombre"
                @update:modelValue="
                  (curso: ICurso) => {
                    if (typeof curso === 'object') {
                      setFieldValue('cursoId', curso.id)
                      elegirCursoDivision(curso)
                    }
                  }
                "
                :invalid="meta.touched && errors.length > 0"
                :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
              />
              <ErrorMessage name="cursoId" class="text-red-500" />
            </div>
          </Field>
          <Field name="modeloId" v-slot="{ meta, errors }">
            <div>
              <label for="modeloId">Modelo</label>
              <v-autocomplete
                fluid
                :modelValue="clase?.modelo?.nombre"
                :suggestions="modelos"
                @complete="buscarModelo"
                optionLabel="nombre"
                @update:modelValue="
                  (curso: ICurso) => {
                    if (typeof curso === 'object') {
                      setFieldValue('modeloId', curso.id)
                    }
                  }
                "
                :invalid="meta.touched && errors.length > 0"
                :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
              />
              <ErrorMessage name="modeloId" class="text-red-500" />
            </div>
          </Field>
        </div>
      </div>
    </section>

    <section class="seccion-form">
      <h3 class="seccion-form-titulo">Lugar</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3">
        <div class="contents">
          <Field name="ubicacionId" v-slot="{ field, meta, errors }">
            <div>
              <label for="ubicacionId">Ubicación</label>
              <v-select
                fluid
                :options="ubicaciones"
                optionLabel="nombre"
                optionValue="id"
                :modelValue="field.value"
                @update:modelValue="field.onChange"
                :invalid="meta.touched && errors.length > 0"
                :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
              />
              <ErrorMessage name="ubicacionId" class="text-red-500" />
            </div>
          </Field>

          <Field name="sala" v-slot="{ field, meta, errors }">
            <div>
              <label for="sala">Sala</label>
              <v-inputtext
                fluid
                :modelValue="field.value"
                @update:modelValue="field.onChange"
                :invalid="meta.touched && errors.length > 0"
                :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
              />
              <ErrorMessage name="sala" class="text-red-500" />
            </div>
          </Field>
        </div>

        <!-- <TablaRequerimientosCurso :requerimientosCurso="clase?.curso!.requerimientosCursos!" /> -->
      </div>
    </section>

    <section class="seccion-form">
      <h3 class="seccion-form-titulo">Datos para la DC-3</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3">
        <Field name="ocupacionId" v-slot="{ meta, errors }">
          <div>
            <label for="ocupacionId">Ocupación específica</label>
            <v-autocomplete
              fluid
              :modelValue="nombreOcupacion"
              :suggestions="ocupaciones"
              @complete="buscarOcupacion"
              optionLabel="nombre"
              @update:modelValue="
                (ocupacion: IOcupacion | string) => {
                  if (typeof ocupacion === 'object' && ocupacion) {
                    setFieldValue('ocupacionId', ocupacion.id)
                    nombreOcupacion = ocupacion.nombre
                  } else nombreOcupacion = ocupacion ?? ''
                }
              "
              :invalid="meta.touched && errors.length > 0"
              :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
            />
            <ErrorMessage name="ocupacionId" class="text-red-500" />
          </div>
        </Field>

        <Field name="areaTematicaId" v-slot="{ meta, errors }">
          <div>
            <label for="areaTematicaId">Área temática</label>
            <v-autocomplete
              fluid
              :modelValue="nombreAreaTematica"
              :suggestions="areasTematicas"
              @complete="buscarAreaTematica"
              optionLabel="nombre"
              @update:modelValue="
                (areaTematica: IAreaTematica | string) => {
                  if (typeof areaTematica === 'object' && areaTematica) {
                    setFieldValue('areaTematicaId', areaTematica.id)
                    nombreAreaTematica = areaTematica.nombre
                  } else nombreAreaTematica = areaTematica ?? ''
                }
              "
              :invalid="meta.touched && errors.length > 0"
              :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
            />
            <ErrorMessage name="areaTematicaId" class="text-red-500" />
          </div>
        </Field>

        <Field name="representanteEmpresaId" v-slot="{ meta, errors }">
          <div>
            <label for="representanteEmpresaId">Representante empresa</label>
            <BusquedaEmpleados
              :nombre="nombreRepresentanteEmpresa"
              :seleccionar-empleado="seleccionarRepresentanteEmpresa"
              :boton="false"
              :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
              :invalid="meta.touched && errors.length > 0"
            />
            <ErrorMessage name="representanteEmpresaId" class="text-red-500" />
          </div>
        </Field>

        <Field name="representanteEmpleadosId" v-slot="{ meta, errors }">
          <div>
            <label for="representanteEmpleadosId">Representante trabajadores</label>
            <BusquedaEmpleados
              :nombre="nombreRepresentanteEmpleados"
              :seleccionar-empleado="seleccionarRepresentanteEmpleados"
              :boton="false"
              :disabled="clase?.estatus === 'en curso' || clase?.estatus === 'finalizada'"
              :invalid="meta.touched && errors.length > 0"
            />
            <ErrorMessage name="representanteEmpleadosId" class="text-red-500" />
          </div>
        </Field>
      </div>
    </section>

    <div class="flex justify-end gap-3">
      <!-- Javier (27-dic-2026): si solo se consulta (no hay Guardar), el botón dice "Cerrar" -->
      <v-button
        icon="pi pi-times"
        :label="puedeGuardar ? 'Cancelar' : 'Cerrar'"
        :severity="puedeGuardar ? 'danger' : 'secondary'"
        size="small"
        text
        @click="cancelar"
      />

      <v-button
        icon="pi pi-save"
        label="Guardar"
        size="small"
        type="submit"
        :loading="pendiente"
        v-if="puedeGuardar"
      />
    </div>
  </form>
</template>

<style scoped></style>
