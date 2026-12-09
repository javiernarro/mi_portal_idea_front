import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const cargoRutas: RouteRecordRaw = {
  path: '/cargos',
  name: 'cargos',
  redirect: { name: 'lista-cargos' },
  component: () => import('@/pages/CargosPage.vue'),
  children: [
    {
      path: '/lista-cargos',
      name: 'lista-cargos',
      meta: {
        ruta_permitida: 'Cargos.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaCargos.vue'),
      children: [
        {
          path: '/crear-cargo',
          name: 'crear-cargo',
          meta: {
            ruta_permitida: 'Cargos.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearCargo.vue'),
        },
        {
          path: '/modificar-cargo/:id',
          name: 'modificar-cargo',
          meta: {
            ruta_permitida: 'Cargos.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarCargo.vue'),
        },
        {
          path: '/bitacora-cargo/:id',
          name: 'bitacora-cargo',
          meta: {
            ruta_permitida: 'Cargos.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraCargo.vue'),
        },
      ],
    },
  ],
}
