import { verificarEmpleado } from '@/guards/verificarEmpleado'
import NotFoundPage from '@/pages/NotFoundPage.vue'
import { verificarAutenticacion } from '@/guards/verificarAutenticacion'
import { areaTemaricaRutas } from '@/components/areaTematica/router'
import { cargoRutas } from '@/components/cargo/router'
import { centroCostosRutas } from '@/components/centroCosto/router'
import { claseRutas } from '@/components/clase/router'
import { cursoRutas } from '@/components/curso/router'
import { departamentoRouter } from '@/components/departamento/router'
import { empleadoRutas } from '@/components/empleado/router'
import { empresaRutas } from '@/components/empresa/router'
import { agenteRutas, documentosAgenteRuta } from '@/components/agente/router'
import { misCursosRutas } from '@/components/misCursos/router'
import { modeloRutas } from '@/components/modelo/router'
import { ocupacionRutas } from '@/components/ocupacion/router'
import { ordenRutas } from '@/components/orden/router'
import { cotizacionRutas } from '@/components/cotizacion/router'
import { perfilRutas } from '@/components/perfil/router'
import { puestoRutas } from '@/components/puesto/router'
import { requerimientoRutas } from '@/components/requerimiento/router'
import { sucursalRutas } from '@/components/sucursal/router'
import { ubicacionRutas } from '@/components/ubicacion/router'
import { createRouter, createWebHistory } from 'vue-router'
import { iniciarProgreso, terminarProgreso } from '@/helper/progreso'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'login',
      // Con sesión abierta, la dirección principal lleva a Inicio (si la sesión ya venció, el portal regresa aquí)
      beforeEnter: async () => ((await verificarEmpleado()) ? '/home' : true),
      component: () => import('@/pages/LoginPage.vue'),
    },
    {
      path: '/home',
      name: 'home',
      beforeEnter: [verificarAutenticacion],
      component: () => import('@/pages/HomePage.vue'),
    },
    {
      // Punto 10: Mi cuenta > Cambiar contraseña (cualquier persona con sesión)
      path: '/cambiar-password',
      name: 'cambiar-password',
      beforeEnter: [verificarAutenticacion],
      component: () => import('@/pages/CambiarPasswordPage.vue'),
    },
    {
      // Tutoriales en video (Javier, 22-dic-2026): cualquier persona con sesión ve solo los de su perfil
      path: '/tutoriales',
      name: 'tutoriales',
      beforeEnter: [verificarAutenticacion],
      component: () => import('@/pages/TutorialesPage.vue'),
    },
    {
      path: '/gestion-tutoriales',
      name: 'gestion-tutoriales',
      beforeEnter: [verificarAutenticacion],
      meta: {
        ruta_permitida: 'Tutoriales.Administrar',
      },
      component: () => import('@/pages/GestionTutorialesPage.vue'),
    },
    {
      path: '/reporte-tutoriales',
      name: 'reporte-tutoriales',
      beforeEnter: [verificarAutenticacion],
      meta: {
        ruta_permitida: 'Tutoriales.Reporte',
      },
      component: () => import('@/pages/ReporteTutorialesPage.vue'),
    },
    {
      ...areaTemaricaRutas,
      path: '/areas-tematicas',
    },
    {
      ...cargoRutas,
      path: '/cargos',
    },
    {
      ...centroCostosRutas,
      path: '/centros-costos',
    },
    {
      ...claseRutas,
      path: '/clases',
    },
    {
      ...cursoRutas,
      path: '/cursos',
    },
    {
      ...departamentoRouter,
      path: '/departamentos',
    },
    {
      ...empleadoRutas,
      path: '/empleados',
    },
    {
      ...empresaRutas,
      path: '/empresas',
    },
    {
      // Agentes capacitadores externos (Javier, 15-dic-2026)
      ...agenteRutas,
      path: '/agentes',
    },
    documentosAgenteRuta,
    {
      ...misCursosRutas,
      path: '/mis-cursos',
    },
    {
      ...modeloRutas,
      path: '/modelos',
    },
    {
      ...ocupacionRutas,
      path: '/ocupaciones',
    },
    {
      ...ordenRutas,
      path: '/ordenes',
    },
    {
      ...cotizacionRutas,
      path: '/cotizaciones',
    },
    {
      ...perfilRutas,
      path: '/perfiles',
    },
    {
      ...puestoRutas,
      path: '/puestos',
    },
    {
      ...requerimientoRutas,
      path: '/requerimientos',
    },
    {
      // Buscador de capacitaciones (Javier, 9-dic-2026)
      path: '/buscador-capacitaciones',
      name: 'buscador-capacitaciones',
      beforeEnter: [verificarAutenticacion],
      meta: {
        ruta_permitida: 'BuscadorCapacitaciones.Ver',
      },
      component: () => import('@/pages/BuscadorCapacitacionesPage.vue'),
    },
    {
      path: '/consulta-recat',
      name: 'consulta-recat',
      beforeEnter: [verificarAutenticacion],
      meta: {
        ruta_permitida: 'ConsultaReCat.Ver',
      },
      component: () => import('@/pages/ConsultaReCatPage.vue'),
    },
    {
      // Cualquier persona con sesion: solo ve su propio hospedaje
      path: '/mi-hospedaje',
      name: 'mi-hospedaje',
      beforeEnter: [verificarAutenticacion],
      component: () => import('@/pages/MiHospedajePage.vue'),
    },
    {
      path: '/alimentos-hospedaje',
      name: 'alimentos-hospedaje',
      beforeEnter: [verificarAutenticacion],
      meta: {
        ruta_permitida: 'AlimentosHospedaje.Ver',
      },
      component: () => import('@/pages/AlimentosHospedajePage.vue'),
    },
    {
      ...sucursalRutas,
      path: '/sucursales',
    },
    {
      ...ubicacionRutas,
      path: '/ubicaciones',
    },
    {
      path: '/verificar-cuenta',
      name: 'verificar-cuenta',
      component: () => import('@/pages/VerificarCuentaPage.vue'),
    },
    {
      path: '/password-olvidada',
      name: 'password-olvidada',
      component: () => import('@/pages/PasswordOlvidadaPage.vue'),
    },
    {
      path: '/recuperar-password',
      name: 'recuperar-password',
      component: () => import('@/pages/RecuperarPassworPage.vue'),
    },
    {
      path: '/unauthorized',
      name: 'unauthorized',
      component: () => import('@/pages/UnauthorizedPage.vue'),
      beforeEnter: [verificarAutenticacion],
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'NotFoundPage',
      redirect: { name: 'notFound' },
      component: NotFoundPage,
      beforeEnter: [verificarAutenticacion],
      children: [
        {
          path: '/:pathMatch(.*)*',
          name: 'notFound',
          component: () => import('@/components/notfound/NotFound.vue'),
        },
      ],
    },
  ],
})

// Lote 2: las pantallas se descargan al abrirlas. Si se publicó una versión nueva mientras la persona
// tenía el portal abierto, los archivos viejos ya no existen: se recarga la página en la ruta pedida.
// Barra fina de progreso al cambiar de pantalla (no cambia ni detiene la navegación)
let navegando = false
const terminarNavegacion = () => {
  if (navegando) {
    navegando = false
    terminarProgreso()
  }
}
router.beforeEach(() => {
  if (!navegando) {
    navegando = true
    iniciarProgreso()
  }
})
router.afterEach(terminarNavegacion)

router.onError((error, destino) => {
  terminarNavegacion()
  const mensaje = String((error as Error)?.message ?? '')
  if (/dynamically imported module|Importing a module script failed|Failed to fetch/i.test(mensaje)) {
    window.location.assign(destino.fullPath)
  }
})

export default router
