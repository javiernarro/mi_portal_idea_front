import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const puestoRutas: RouteRecordRaw = {
  path: '/puestos',
  name: 'puestos',
  component: () => import('@/pages/PuestosPage.vue'),
  redirect: { name: 'lista-puestos' },
  children: [
    {
      path: '/lista-puestos',
      name: 'lista-puestos',
      meta: {
        ruta_permitida: 'Puestos.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaPuestos.vue'),
      children: [
        {
          path: '/crear-puesto',
          name: 'crear-puesto',
          meta: {
            ruta_permitida: 'Puestos.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearPuesto.vue'),
        },
        {
          path: '/modificar-puesto/:id',
          name: 'modificar-puesto',
          meta: {
            ruta_permitida: 'Puestos.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarPuesto.vue'),
        },
        {
          path: '/bitacora-puesto/:id',
          name: 'bitacora-puesto',
          meta: {
            ruta_permitida: 'Puestos.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraPuesto.vue'),
        },
      ],
    },
  ],
}
