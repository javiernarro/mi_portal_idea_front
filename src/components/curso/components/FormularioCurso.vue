<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Props } from '../interfaces/props'
import { schema } from '../helpers/schema'
import { ErrorMessage, Field, useForm } from 'vee-validate'
import type { ICurso } from '../interfaces/curso'
import RequerimientosCurso from './RequerimientosCurso.vue'
import type { IRequerimiento } from '@/components/requerimiento/interface/requerimineto'
import type { IRequerimientoCurso } from '../interfaces/requerimiento_curso'
import { useToast } from 'primevue'
import useDatos from '@/composables/useDatos'

const { curso, guardar } = defineProps<Props>()
const { activo, tipoCurso, modalidadCurso, divisionCurso } = useDatos()
const toast = useToast()

const initialValues = computed(() => {
  return curso
    ? {
        ...schema.getDefault(),
        ...curso,
      }
    : { ...schema.getDefault(), requerimientosCursos: [] }
})

const { handleSubmit, values, setFieldValue } = useForm<ICurso>({
  initialValues: initialValues.value,
  validationSchema: schema,
})

const agregarRequerimiento = (payload: IRequerimiento) => {
  const buscar = values.requerimientosCursos.find((x) => x.requerimiento?.id === payload.id)

  if (buscar === undefined) {
    const nuevoRequerimiento = {
      id: payload.id,
      cursoId: curso?.id,
      requerimientoId: payload.id,
      requerimiento: payload,
    } as IRequerimientoCurso
    setFieldValue('requerimientosCursos', [...values.requerimientosCursos, nuevoRequerimiento])
    toast.add({
      severity: 'success',
      summary: 'Requerimiento',
      detail: 'Requerimiento agregado',
      group: 'br',
      life: 3000,
    })
  } else {
    toast.add({
      severity: 'error',
      summary: 'Requerimiento',
      detail: 'El requerimiento ya existe en este curso',
      group: 'br',
      life: 3000,
    })
  }
}

const eliminarRequerimiento = (id: number) => {
  const filtro = values.requerimientosCursos.filter((x) => x.id !== id)
  setFieldValue('requerimientosCursos', [...filtro])
}

// Licencia (Javier, 15-dic-2026): algunos cursos otorgan licencia con vigencia; avisos a los 90, 60 y 30 días
const otorgaLicencia = ref<boolean>(!!curso?.licenciaMeses)
const opcionesLicencia = [
  { item: 'No', value: false },
  { item: 'Sí', value: true },
]

const submit = handleSubmit((values: ICurso) => {
  guardar({ ...values, licenciaMeses: otorgaLicencia.value ? (values.licenciaMeses ?? null) : null })
})
</script>

<template>
  <form
    @submit="submit"
    :initial-values="initialValues"
    :validation-schema="schema"
    class="grid grid-cols-1 gap-3"
  >
    <!-- Javier 10-dic-2026: tipo y modalidad en un renglón, como en Crear capacitación -->
    <div class="grid grid-cols-2 gap-3">
      <Field name="tipo" v-slot="{ field, meta, errors }">
        <div>
          <label for="tipo">Tipo de curso</label>
          <v-select
            fluid
            :options="tipoCurso"
            optionLabel="item"
            optionValue="value"
            :modelValue="field.value"
            @update:modelValue="field.onChange"
            :invalid="meta.touched && errors.length > 0"
          />
          <ErrorMessage name="tipo" class="text-red-500" />
        </div>
      </Field>

      <Field name="modalidad" v-slot="{ field, meta, errors }">
        <div>
          <label for="modalidad">Modalidad</label>
          <v-select
            fluid
            :options="modalidadCurso"
            optionLabel="item"
            optionValue="value"
            :modelValue="field.value"
            @update:modelValue="field.onChange"
            :invalid="meta.touched && errors.length > 0"
          />
          <ErrorMessage name="modalidad" class="text-red-500" />
        </div>
      </Field>
    </div>

    <Field name="nombre" v-slot="{ field, meta, errors }">
      <div>
        <label for="nombre">Nombre curso</label>
        <v-inputtext
          fluid
          :modelValue="field.value"
          @update:modelValue="field.onChange"
          :invalid="meta.touched && errors.length > 0"
        />
        <ErrorMessage name="nombre" class="text-red-500" />
      </div>
    </Field>

    <!-- Javier 16-dic-2026: estatus y División en un renglón -->
    <div class="grid grid-cols-2 gap-3">
      <Field name="estatus" v-slot="{ field, meta, errors }">
        <div>
          <label for="estatus">Estatus</label>
          <v-select
            fluid
            :options="activo"
            optionLabel="item"
            optionValue="value"
            :modelValue="field.value"
            @update:modelValue="field.onChange"
            :invalid="meta.touched && errors.length > 0"
          />
          <ErrorMessage name="tipo" class="text-red-500" />
        </div>
      </Field>

      <Field name="division" v-slot="{ field, meta, errors }">
        <div>
          <label for="division">División</label>
          <v-select
            fluid
            :options="divisionCurso"
            optionLabel="item"
            optionValue="value"
            placeholder="Sin definir"
            showClear
            :modelValue="field.value"
            @update:modelValue="(v: unknown) => field.onChange(v ?? null)"
            :invalid="meta.touched && errors.length > 0"
          />
          <ErrorMessage name="division" class="text-red-500" />
        </div>
      </Field>
    </div>

    <div class="grid grid-cols-2 gap-3">
      <div>
        <label for="otorgaLicencia">Otorga licencia</label>
        <v-select fluid :options="opcionesLicencia" optionLabel="item" optionValue="value" v-model="otorgaLicencia" />
      </div>
      <Field name="licenciaMeses" v-slot="{ field, meta, errors }" v-if="otorgaLicencia">
        <div>
          <label for="licenciaMeses">Vigencia (meses)</label>
          <v-inputnumber
            fluid
            :min="1"
            :max="120"
            :modelValue="field.value"
            @update:modelValue="field.onChange"
            :invalid="meta.touched && errors.length > 0"
          />
          <ErrorMessage name="licenciaMeses" class="text-red-500" />
        </div>
      </Field>
    </div>

    <Field name="requerimientosCursos">
      <RequerimientosCurso
        :requerimientos="values?.requerimientosCursos"
        :cursoId="curso?.id"
        :agregarRequerimiento="agregarRequerimiento"
        :eliminarRequerimiento="eliminarRequerimiento"
      />
      <ErrorMessage name="requerimientosCursos" class="text-red-500" />
    </Field>

    <div class="flex justify-end gap-3">
      <v-button
        icon="pi pi-times"
        label="Cancelar"
        severity="danger"
        size="small"
        text
        @click="cancelar"
      />
      <v-button icon="pi pi-save" label="Guardar" size="small" type="submit" :loading="pendiente" />
    </div>
  </form>

  <router-view></router-view>
</template>

<style scoped></style>
