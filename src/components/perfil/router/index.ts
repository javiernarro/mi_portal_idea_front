import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const perfilRutas: RouteRecordRaw = {
  path: '/perfiles',
  name: 'perfiles',
  redirect: { name: 'lista-perfiles' },
  component: () => import('@/pages/PerfilesPage.vue'),
  children: [
    {
      path: '/lista-perfiles',
      name: 'lista-perfiles',
      meta: {
        ruta_permitida: 'Perfiles.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaPerfiles.vue'),
      children: [
        {
          path: '/crear-perfil',
          name: 'crear-perfil',
          meta: {
            ruta_permitida: 'Perfiles.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearPerfil.vue'),
        },
        {
          path: '/modificar-perfil/:id',
          name: 'modificar-perfil',
          meta: {
            ruta_permitida: 'Perfiles.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarPerfil.vue'),
        },
        {
          path: '/bitacora-perfil/:id',
          name: 'bitacora-perfil',
          meta: {
            ruta_permitida: 'Perfiles.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraPerfil.vue'),
        },
      ],
    },
  ],
}
