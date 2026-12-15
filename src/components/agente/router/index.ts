// Gestión > Agentes capacitadores (Javier, 15-dic-2026)
import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import type { RouteRecordRaw } from 'vue-router'

export const agenteRutas: RouteRecordRaw = {
  path: '/agentes',
  name: 'agentes',
  redirect: { name: 'lista-agentes' },
  component: () => import('@/pages/AgentesPage.vue'),
  children: [
    {
      path: '/lista-agentes',
      name: 'lista-agentes',
      meta: { ruta_permitida: 'Agentes.Ver' },
      beforeEnter: [verificarAutenticacion],
      component: () => import('../ui/ListaAgentes.vue'),
      children: [
        {
          path: '/crear-agente',
          name: 'crear-agente',
          meta: { ruta_permitida: 'Agentes.Crear' },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/CrearAgente.vue'),
        },
        {
          path: '/modificar-agente/:id',
          name: 'modificar-agente',
          meta: { ruta_permitida: 'Agentes.Modificar' },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/ModificarAgente.vue'),
        },
        {
          path: '/bitacora-agente/:id',
          name: 'bitacora-agente',
          meta: { ruta_permitida: 'Agentes.Bitacora' },
          beforeEnter: [verificarAutenticacion],
          component: () => import('../ui/BitacoraAgente.vue'),
        },
      ],
    },
  ],
}

/** Documentos del agente de una capacitación (DC-3, diploma, informe final). */
export const documentosAgenteRuta: RouteRecordRaw = {
  path: '/documentos-agente/:id',
  name: 'documentos-agente',
  meta: { ruta_permitida: 'Clases.Cargar.DocumentosAgente' },
  beforeEnter: [verificarAutenticacion],
  component: () => import('@/pages/DocumentosAgentePage.vue'),
}
