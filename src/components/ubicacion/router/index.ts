import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const ubicacionRutas: RouteRecordRaw = {
  path: '/ubicaciones',
  name: 'ubicaciones',
  component: () => import('@/pages/UbicacionPage.vue'),
  redirect: { name: 'lista-ubicaciones' },
  children: [
    {
      path: '/lista-ubicaciones',
      name: 'lista-ubicaciones',
      meta: {
        ruta_permitida: 'Ubicaciones.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaUbicaciones.vue'),
      children: [
        {
          path: '/crear-ubicacion',
          name: 'crear-ubicacion',
          meta: {
            ruta_permitida: 'Ubicaciones.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearUbicacion.vue'),
        },
        {
          path: '/modificar-ubicacion/:id',
          name: 'modificar-ubicacion',
          meta: {
            ruta_permitida: 'Ubicaciones.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarUbicacion.vue'),
        },
        {
          path: '/bitacora-ubicacion/:id',
          name: 'bitacora-ubicacion',
          meta: {
            ruta_permitida: 'Ubicaciones.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraUbicacion.vue'),
        },
      ],
    },
  ],
}
