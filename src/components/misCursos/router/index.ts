import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const misCursosRutas: RouteRecordRaw = {
  path: '/mis-cursos',
  name: 'mis-cursos',
  redirect: { name: 'lista-mis-cursos' },
  component: () => import('@/pages/MisCursosPage.vue'),
  children: [
    {
      path: '/lista-mis-cursos',
      name: 'lista-mis-cursos',
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaMisCursos.vue'),
      children: [
        {
          path: '/certificado-pdf/:id',
          name: 'certificado-pdf',
          component: () => import('../components/CertificadoPDF.vue'),
        },
      ],
    },
  ],
}
