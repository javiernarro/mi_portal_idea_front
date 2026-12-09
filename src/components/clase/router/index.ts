import { verificarAutenticacion } from '@/guards/verificarAutenticacion'

export const claseRutas = {
  path: '/clases',
  name: 'clases',
  redirect: { name: 'lista-clases' },
  component: () => import('@/pages/ClasesPage.vue'),
  children: [
    {
      path: '/lista-clases',
      name: 'lista-clases',
      meta: {
        ruta_permitida: 'Clases.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaClases.vue'),
      children: [
        {
          path: '/ver-clase/:id',
          name: 'ver-clase',
          meta: {
            ruta_permitida: 'Clases.Ver',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/VerClase.vue'),
        },
        {
          path: '/crear-clase',
          name: 'crear-clase',
          meta: {
            ruta_permitida: 'Clases.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearClase.vue'),
        },
        {
          path: '/modificar-clase/:id',
          name: 'modificar-clase',
          meta: {
            ruta_permitida: 'Clases.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarClase.vue'),
        },
        {
          path: '/enlazar-clases',
          name: 'enlazar-clases',
          component: () => import('../ui/EnlazarClases.vue'),
        },
        {
          path: '/enlazar-clase/:id',
          name: 'enlazar-clase',
          meta: {
            ruta_permitida: 'Clases.Enlazar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ListaClasesPadres.vue'),
        },
        {
          path: '/calificar-clase/:id',
          name: 'calificar-clase',
          meta: {
            ruta_permitida: 'Clases.Calificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CalificarClase.vue'),
          children: [
            {
              path: '/subir-archivos-clase/:id',
              name: 'subir-archivos-clase',
              component: () => import('../ui/ArchivosClase.vue'),
            },
          ],
        },
        {
          path: '/lista-instructore/:id',
          name: 'lista-instructores',
          component: () => import('../ui/ListaInstructores.vue'),
        },
        {
          path: '/archivos-clase/:id',
          name: 'archivos-clase',
          component: () => import('../ui/ArchivosClase.vue'),
        },
        {
          path: '/lista-alumnos/:id',
          name: 'lista-alumnos',
          component: () => import('../ui/ListaAlumnos.vue'),
        },
        {
          path: '/bitacora-clase/:id',
          name: 'bitacora-clase',
          meta: {
            ruta_permitida: 'Clases.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraClase.vue'),
        },
      ],
    },
  ],
}
