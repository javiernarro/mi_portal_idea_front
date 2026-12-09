import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const departamentoRouter: RouteRecordRaw = {
  path: '/departamentos',
  name: 'departamentos',
  redirect: { name: 'lista-departamentos' },
  component: () => import('@/pages/DepartamentosPage.vue'),
  children: [
    {
      path: '/lista-departamentos',
      name: 'lista-departamentos',
      meta: {
        ruta_permitida: 'Departamentos.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaDepartamentos.vue'),
      children: [
        {
          path: '/crear-departamento',
          name: 'crear-departamento',
          meta: {
            ruta_permitida: 'Departamentos.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearDepartamento.vue'),
        },
        {
          path: '/modificar-departamento/:id',
          name: 'modificar-departamento',
          meta: {
            ruta_permitida: 'Departamentos.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarDepartamento.vue'),
        },
        {
          path: '/bitacora-departamento/:id',
          name: 'bitacora-departamento',
          meta: {
            ruta_permitida: 'Departamentos.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraDepartamento.vue'),
        },
      ],
    },
  ],
}
