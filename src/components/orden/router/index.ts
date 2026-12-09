import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const ordenRutas: RouteRecordRaw = {
  path: '/ordenes',
  name: 'ordenes',
  redirect: { name: 'lista-ordenes' },
  component: () => import('@/pages/OrdenesPage.vue'),
  children: [
    {
      path: '/lista-ordenes',
      name: 'lista-ordenes',
      meta: {
        ruta_permitida: 'Ordenes.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaOrdenes.vue'),
      children: [
        {
          path: '/crear-orden',
          name: 'crear-orden',
          meta: {
            ruta_permitida: 'Ordenes.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearOrden.vue'),
        },
        {
          path: '/modificar-orden/:id',
          name: 'modificar-orden',
          meta: {
            ruta_permitida: 'Ordenes.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarOrden.vue'),
        },
        {
          path: '/bitacora-orden/:id',
          name: 'bitacora-orden',
          meta: {
            ruta_permitida: 'Ordenes.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraOrden.vue'),
        },
      ],
    },
  ],
}
