import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const requerimientoRutas: RouteRecordRaw = {
  path: '/requerimientos',
  name: 'requerimientos',
  redirect: { name: 'lista-requerimientos' },
  component: () => import('@/pages/RequerimientosPage.vue'),
  children: [
    {
      meta: {
        ruta_permitida: 'Requerimientos.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      path: '/lista-requerimientos',
      name: 'lista-requerimientos',
      component: () => import('../ui/ListaRequerimientos.vue'),
      children: [
        {
          path: '/crear-requerimiento',
          name: 'crear-requerimiento',
          meta: {
            ruta_permitida: 'Requerimientos.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearRequerimiento.vue'),
        },
        {
          path: '/modificar-requerimiento/:id',
          name: 'modificar-requerimiento',
          meta: {
            ruta_permitida: 'Requerimientos.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarRequerimiento.vue'),
        },
        {
          path: '/bitacora-requerimiento/:id',
          name: 'bitacora-requerimiento',
          meta: {
            ruta_permitida: 'Requerimientos.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraRequerimiento.vue'),
        },
      ],
    },
  ],
}
