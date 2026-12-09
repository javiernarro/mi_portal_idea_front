import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const areaTemaricaRutas: RouteRecordRaw = {
  path: '/areas-tematicas',
  name: 'areas-tematicas',
  redirect: { name: 'lista-areas-tematicas' },
  component: () => import('@/pages/AreasTematicasPage.vue'),
  children: [
    {
      path: '/lista-areas-tematicas',
      name: 'lista-areas-tematicas',
      meta: {
        ruta_permitida: 'AreasTematicas.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaAreasTematicas.vue'),
      children: [
        {
          path: '/crear-area-tematica',
          name: 'crear-area-tematica',
          meta: {
            ruta_permitida: 'AreasTematicas.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearAreaTematica.vue'),
        },
        {
          path: '/modificar-area-tematica/:id',
          name: 'modificar-area-tematica',
          meta: {
            ruta_permitida: 'AreasTematicas.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarAreaTematica.vue'),
        },
        {
          path: '/bitacora-area-tematica/:id',
          name: 'bitacora-area-tematica',
          meta: {
            ruta_permitida: 'AreasTematicas.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraAreaTematica.vue'),
        },
      ],
    },
  ],
}
