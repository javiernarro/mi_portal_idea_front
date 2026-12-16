import * as yup from 'yup'
import type { IRequerimientoCurso } from '../interfaces/requerimiento_curso'

export const schema = yup.object({
  tipo: yup
    .string()
    .oneOf(['interno', 'externo'])
    .nullable()
    .default('interno')
    .required('El campo es requerido.'),
  modalidad: yup
    .string()
    .oneOf(['cek', 'elearning'])
    .nullable()
    .default('cek')
    .required('El campo es requerido.'),
  // Javier 16-dic-2026: División del curso (vacío = sin definir). Almacén limita quién se inscribe.
  division: yup.string().oneOf(['servicios', 'ems', 'almacen']).nullable().default(null),
  nombre: yup.string().required('El campo es requerido'),
  estatus: yup.boolean().default(true).required('El campo es requerido'),
  licenciaMeses: yup
    .number()
    .integer('Solo meses completos')
    .min(1, 'Mínimo 1 mes')
    .max(120, 'Máximo 120 meses')
    .nullable()
    .default(null),
  requerimientosCursos: yup.array<IRequerimientoCurso[]>().when('tipo', (tipo, schema) => {
    // if (tipo[0] === 'interno') {
    //   return schema.min(1, 'Debe tener al menos una ocupación')
    //   .required('El campo es requerido')
    // }
    return schema.notRequired()
  }),
})
