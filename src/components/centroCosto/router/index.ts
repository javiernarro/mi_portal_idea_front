import { verificarAutenticacion } from '@/guards/verificarAutenticacion'

export const centroCostosRutas = {
  path: '/centros-costos',
  name: 'centros-costos',
  component: () => import('@/pages/CentrosCostosPage.vue'),
  redirect: { name: 'lista-centros-costos' },
  children: [
    {
      path: '/lista-centros-costos',
      name: 'lista-centros-costos',
      meta: {
        ruta_permitida: 'CentrosCostos.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaCentrosCostos.vue'),
      children: [
        {
          path: '/crear-centro-costo',
          name: 'crear-centro-costo',
          meta: {
            ruta_permitida: 'CentrosCostos.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearCentroCosto.vue'),
        },
        {
          path: '/modificar-centro-costo/:id',
          name: 'modificar-centro-costo',
          meta: {
            ruta_permitida: 'CentrosCostos.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarCentroCosto.vue'),
        },
        {
          path: '/bitacora-centro-costo/:id',
          name: 'bitacora-centro-costo',
          meta: {
            ruta_permitida: 'CentrosCostos.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraCentroCosto.vue'),
        },
      ],
    },
  ],
}
