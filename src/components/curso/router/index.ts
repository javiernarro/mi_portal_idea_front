import { verificarAutenticacion } from '@/guards/verificarAutenticacion'

export const cursoRutas = {
  path: '/cursos',
  name: 'cursos',
  redirect: { name: 'lista-cursos' },
  component: () => import('@/pages/CursosPage.vue'),
  children: [
    {
      path: '/lista-cursos',
      name: 'lista-cursos',
      meta: {
        ruta_permitida: 'Cursos.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaCursos.vue'),
      children: [
        {
          path: '/crear-curso',
          name: 'crear-curso',
          meta: {
            ruta_permitida: 'Cursos.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearCurso.vue'),
        },
        {
          path: '/modificar-curso/:id',
          name: 'modificar-curso',
          meta: {
            ruta_permitida: 'Cursos.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarCurso.vue'),
        },
        {
          path: '/bitacora-curso/:id',
          name: 'bitacora-curso',
          meta: {
            ruta_permitida: 'Cursos.Bitacora',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraCurso.vue'),
        },
      ],
    },
  ],
}
