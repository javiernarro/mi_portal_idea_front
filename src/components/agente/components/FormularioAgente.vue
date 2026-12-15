<script setup lang="ts">
import { computed } from 'vue'
import type { Props } from '../interfaces/props'
import { schema } from '../helpers/schema'
import { ErrorMessage, Field, useForm } from 'vee-validate'
import type { IAgente } from '../interfaces/agente'
import useDatos from '@/composables/useDatos'

const { agente, guardar } = defineProps<Props>()

const { activo } = useDatos()

const initialValues = computed(() => {
  if (!agente) return { ...schema.getDefault() }
  const { id, razonSocial, registroStps, rfc, activo } = agente
  return { ...schema.getDefault(), id, razonSocial, registroStps, rfc, activo }
})

const { handleSubmit } = useForm<IAgente>({
  initialValues: initialValues.value,
  validationSchema: schema,
})

const submit = handleSubmit((values) => {
  guardar({ ...values, id: agente?.id })
})
</script>

<template>
  <form @submit="submit" class="grid grid-cols-1 gap-3">
    <Field name="razonSocial" v-slot="{ field, meta, errors }">
      <div>
        <label for="razonSocial">Nombre o razón social</label>
        <v-inputtext
          fluid
          :modelValue="field.value"
          @update:modelValue="field.onChange"
          :invalid="meta.touched && errors.length > 0"
        />
        <ErrorMessage name="razonSocial" class="text-red-500" />
      </div>
    </Field>

    <Field name="registroStps" v-slot="{ field, meta, errors }">
      <div>
        <label for="registroStps">Registro STPS</label>
        <v-inputtext
          fluid
          :modelValue="field.value"
          @update:modelValue="field.onChange"
          :invalid="meta.touched && errors.length > 0"
        />
        <ErrorMessage name="registroStps" class="text-red-500" />
      </div>
    </Field>

    <Field name="rfc" v-slot="{ field, meta, errors }">
      <div>
        <label for="rfc">RFC</label>
        <v-inputtext
          fluid
          :modelValue="field.value"
          @update:modelValue="field.onChange"
          :invalid="meta.touched && errors.length > 0"
        />
        <ErrorMessage name="rfc" class="text-red-500" />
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
</template>

<style scoped></style>
