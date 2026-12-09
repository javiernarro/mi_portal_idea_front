import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const ocupacionRutas: RouteRecordRaw = {
  path: '/ocupaciones',
  name: 'ocupaciones',
  redirect: { name: 'lista-ocupaciones' },
  component: () => import('@/pages/OcupacionesPage.vue'),
  children: [
    {
      path: '/lista-ocupaciones',
      name: 'lista-ocupaciones',
      meta: {
        ruta_permitida: 'Ocupaciones.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaOcupaciones.vue'),
      children: [
        {
          path: '/crear-ocupacion',
          name: 'crear-ocupacion',
          meta: {
            ruta_permitida: 'Ocupaciones.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearOcupacion.vue'),
        },
        {
          path: '/modificar-ocupacion/:id',
          name: 'modificar-ocupacion',
          meta: {
            ruta_permitida: 'Ocupaciones.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarOcupacion.vue'),
        },
        {
          path: '/bitacora-ocupacion/:id',
          name: 'bitacora-ocupacion',
          meta: {
            ruta_permitida: 'Ocupaciones.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraOcupacion.vue'),
        },
      ],
    },
  ],
}
