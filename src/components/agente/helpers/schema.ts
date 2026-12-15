import * as yup from 'yup'

const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/
const CURP = /^[A-Z]{4}\d{6}[HMX][A-Z]{5}[0-9A-Z]\d$/
const opcional = (v: unknown) => (v === '' || v === undefined ? null : v)

export const schema = yup.object({
  razonSocial: yup.string().trim().min(3, 'Mínimo 3 caracteres.').max(150).required('Campo requerido.'),
  registroStps: yup.string().trim().max(60).nullable().transform(opcional),
  rfc: yup
    .string()
    .trim()
    .uppercase()
    .nullable()
    .transform(opcional)
    .test('rfc', 'RFC no válido (12 o 13 caracteres).', (v) => !v || RFC.test(v)),
  activo: yup.boolean().default(true).required('El campo es requerido.'),
})

export const schemaInstructor = yup.object({
  primerNombre: yup.string().trim().max(35).required('Campo requerido.'),
  segundoNombre: yup.string().trim().max(35).nullable().transform(opcional),
  apellidoPaterno: yup.string().trim().max(35).required('Campo requerido.'),
  apellidoMaterno: yup.string().trim().max(35).nullable().transform(opcional),
  curp: yup
    .string()
    .trim()
    .uppercase()
    .nullable()
    .transform(opcional)
    .test('curp', 'CURP no válida (18 caracteres).', (v) => !v || CURP.test(v.replace(/\s/g, ''))),
  activo: yup.boolean().default(true),
})
