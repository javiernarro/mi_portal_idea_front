import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const empleadoRutas: RouteRecordRaw = {
  path: '/empleados',
  name: 'empleados',
  redirect: { name: 'lista-empleados' },
  component: () => import('@/pages/EmpleadosPage.vue'),
  children: [
    {
      path: '/lista-empleados',
      name: 'lista-empleados',
      meta: {
        ruta_permitida: 'Empleados.Ver',
      },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaEmpleados.vue'),
      children: [
        {
          path: '/crear-empleado',
          name: 'crear-empleado',
          meta: {
            ruta_permitida: 'Empleados.Crear',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearEmpleado.vue'),
        },
        {
          path: '/modificar-empleado/:id',
          name: 'modificar-empleado',
          meta: {
            ruta_permitida: 'Empleados.Modificar',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarEmpleado.vue'),
        },
        {
          path: '/bitacora-empleado/:id',
          name: 'bitacora-empleado',
          component: () => import('@/components/empleado/ui/BitacoraEmpleado.vue'),
        },
        {
          path: '/jerarquia/:id',
          name: 'jerarquia',
          component: () => import('../ui/JerarquiaEmpleado.vue'),
        },
        {
          path: '/kardex/:id',
          name: 'kardex',
          meta: {
            ruta_permitida: 'Empleados.Kardex.Ver',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/KardexEmpleado.vue'),
        },
        {
          path: '/cursos-empleado/:id',
          name: 'cursos-empleado',
          meta: {
            ruta_permitida: 'Empleados.Ver',
          },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CursosEmpleado.vue'),
          children: [
            {
              path: '/certificado-empleado-pdf/:id',
              name: 'certificado-empleado-pdf',
              component: () => import('../ui/CertificadoEmpleadoPDF.vue'),
            },
          ],
        },
      ],
    },
  ],
}
