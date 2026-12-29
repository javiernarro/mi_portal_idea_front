import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const cotizacionRutas: RouteRecordRaw = {
  path: '/cotizaciones',
  name: 'cotizaciones',
  redirect: { name: 'lista-cotizaciones' },
  component: () => import('@/pages/CotizacionesPage.vue'),
  children: [
    {
      path: '/lista-cotizaciones',
      name: 'lista-cotizaciones',
      meta: { ruta_permitida: 'Cotizaciones.Ver' },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaCotizaciones.vue'),
      children: [
        {
          path: '/detalle-cotizacion/:id(\\d+)',
          name: 'detalle-cotizacion',
          meta: { ruta_permitida: 'Cotizaciones.Ver' },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/DetalleCotizacion.vue'),
        },
      ],
    },
  ],
}
