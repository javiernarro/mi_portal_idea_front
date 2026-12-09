import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const empresaRutas: RouteRecordRaw = {
  path: '/empresas',
  name: 'empresas',
  redirect: { name: 'lista-empresas' },
  component: () => import('@/pages/EmpresasPage.vue'),
  children: [
    {
      path: '/lista-empresas',
      name: 'lista-empresas',
      meta: {
        ruta_permitida: 'Empresas.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaEmpresas.vue'),
      children: [
        {
          path: '/crear-empresa',
          name: 'crear-empresa',
          meta: {
            ruta_permitida: 'Empresas.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearEmpresa.vue'),
        },
        {
          path: '/modificar-empresa/:id',
          name: 'modificar-empresa',
          meta: {
            ruta_permitida: 'Empresas.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarEmpresa.vue'),
        },
        {
          path: '/bitacora-empresa/:id',
          name: 'bitacora-empresa',
          meta: {
            ruta_permitida: 'Empresas.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraEmpresa.vue'),
        },
      ],
    },
  ],
}
