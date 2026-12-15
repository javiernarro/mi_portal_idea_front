<script setup lang="ts">
import { computed } from 'vue'
import type { PropsInstructor } from '../interfaces/props'
import { schemaInstructor } from '../helpers/schema'
import { ErrorMessage, Field, useForm } from 'vee-validate'
import type { IInstructorAgente } from '../interfaces/agente'
import useDatos from '@/composables/useDatos'

const { instructor, guardar } = defineProps<PropsInstructor>()

const { activo } = useDatos()

const initialValues = computed(() => ({ ...schemaInstructor.getDefault(), ...(instructor ?? {}) }))

const { handleSubmit } = useForm<IInstructorAgente>({
  initialValues: initialValues.value,
  validationSchema: schemaInstructor,
})

const submit = handleSubmit((values) => {
  guardar({ ...values, id: instructor?.id, agenteId: instructor?.agenteId ?? values.agenteId })
})

const campos: { name: keyof IInstructorAgente; label: string }[] = [
  { name: 'primerNombre', label: 'Primer nombre' },
  { name: 'segundoNombre', label: 'Segundo nombre' },
  { name: 'apellidoPaterno', label: 'Apellido paterno' },
  { name: 'apellidoMaterno', label: 'Apellido materno' },
  { name: 'curp', label: 'CURP' },
]
</script>

<template>
  <form @submit="submit" class="grid grid-cols-1 md:grid-cols-2 gap-3">
    <Field v-for="c in campos" :key="c.name" :name="c.name" v-slot="{ field, meta, errors }">
      <div>
        <label :for="c.name">{{ c.label }}</label>
        <v-inputtext
          fluid
          :modelValue="field.value"
          @update:modelValue="field.onChange"
          :invalid="meta.touched && errors.length > 0"
        />
        <ErrorMessage :name="c.name" class="text-red-500" />
      </div>
    </Field>

    <Field name="activo" v-slot="{ field, meta, errors }">
      <div>
        <label for="activo">Estatus</label>
        <v-select
          fluid
          :options="activo"
          optionLabel="item"
          optionValue="value"
          :modelValue="field.value"
          @update:modelValue="field.onChange"
          :invalid="meta.touched && errors.length > 0"
        />
        <ErrorMessage name="activo" class="text-red-500" />
      </div>
    </Field>

    <div class="flex justify-end gap-3 md:col-span-2">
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
</template>

<style scoped></style>
