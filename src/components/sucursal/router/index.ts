import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const sucursalRutas: RouteRecordRaw = {
  path: '/sucursales',
  name: 'sucursales',
  redirect: { name: 'lista-sucursales' },
  component: () => import('@/pages/SucursalesPage.vue'),
  children: [
    {
      path: '/lista-sucursales',
      name: 'lista-sucursales',
      meta: {
        ruta_permitida: 'Sucursales.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaSucursales.vue'),
      children: [
        {
          path: '/crear-sucursal',
          name: 'crear-sucursal',
          meta: {
            ruta_permitida: 'Sucursales.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearSucursal.vue'),
        },
        {
          path: '/modificar-sucursal/:id',
          name: 'modificar-sucursal',
          meta: {
            ruta_permitida: 'Sucursales.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarSucursal.vue'),
        },
        {
          path: '/bitacora-sucursal/:id',
          name: 'bitacora-sucursal',
          meta: {
            ruta_permitida: 'Sucursales.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraSucursal.vue'),
        },
      ],
    },
  ],
}
