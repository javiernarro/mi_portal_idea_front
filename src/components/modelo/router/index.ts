import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const modeloRutas: RouteRecordRaw = {
  path: '/modelos',
  name: 'modelos',
  redirect: { name: 'lista-modelos' },
  component: () => import('@/pages/ModelosPage.vue'),
  children: [
    {
      path: '/lista-modelos',
      name: 'lista-modelos',
      meta: {
        ruta_permitida: 'Modelos.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaModelos.vue'),
      children: [
        {
          path: '/crear-modelo',
          name: 'crear-modelo',
          meta: {
            ruta_permitida: 'Modelos.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearModelo.vue'),
        },
        {
          path: '/modificar-modelo/:id',
          name: 'modificar-modelo',
          meta: {
            ruta_permitida: 'Modelos.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarModelo.vue'),
        },
        {
          path: '/bitacora-modelo/:id',
          name: 'bitacora-modelo',
          meta: {
            ruta_permitida: 'Modelos.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraModelo.vue'),
        },
      ],
    },
  ],
}
