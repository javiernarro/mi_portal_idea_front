<script setup lang="ts">
import useAuth from '@/components/auth/composables/useAuth'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { computed, ref, watch } from 'vue'
import { getMiHospedaje } from '@/components/alimentosHospedaje/services/alimentosHospedaje'
import PiePortal from './PiePortal.vue'
import AyudaTutorial from '@/components/tutoriales/components/AyudaTutorial.vue'
import useModoOscuro from '@/composables/useModoOscuro'
import {
  verificarPermiso,
  verificarSiMostrarCapacitacion,
  verificarSiMostrarGestion,
} from '@/guards/verificarPermiso'

const { autenticado } = useAuth()
// En el teléfono (p. ej. al escanear el QR de Caseta) el menú inicia cerrado para no tapar la pantalla
const collapsed = ref<boolean>(window.innerWidth < 768)
const { oscuro } = useModoOscuro()

// "Mi hospedaje" solo aparece a quien tiene hospedaje vigente o próximo
const tieneHospedaje = ref(false)
watch(
  autenticado,
  async (v) => {
    tieneHospedaje.value = v ? !!(await getMiHospedaje().catch(() => []))?.length : false
  },
  { immediate: true },
)

const { nombreEmpleado } = storeToRefs(useAuthStore())

const menu = computed(() => {
  // Se vuelve a armar al entrar o salir y al cambiar de persona: los permisos se leen del navegador
  // y antes el menú de la cuenta anterior se quedaba hasta recargar la página.
  void autenticado.value
  void nombreEmpleado.value
  return [
    {
      title: 'Inicio',
      icon: 'pi pi-home',
      href: '/home',
    },
    {
      title: 'Mis cursos',
      icon: 'pi pi-graduation-cap',
      href: '/mis-cursos',
    },
    {
      title: 'Gestion',
      icon: 'pi pi-cog',
      hidden: !verificarSiMostrarGestion(),
      child: [
        {
          href: '/empleados',
          title: 'Empleados',
          icon: 'pi pi-users',
          hidden: !verificarPermiso('Empleados.Ver'),
        },
        {
          href: '/perfiles',
          title: 'Perfiles',
          icon: 'pi pi-address-book',
          hidden: !verificarPermiso('Perfiles.Ver'),
        },
        {
          href: '/ubicaciones',
          title: 'Ubicaciones',
          icon: 'pi pi-map-marker',
          hidden: !verificarPermiso('Ubicaciones.Ver'),
        },
        {
          href: '/departamentos',
          title: 'Departamentos',
          icon: 'pi pi-building-columns',
          hidden: !verificarPermiso('Departamentos.Ver'),
        },
        {
          href: '/empresas',
          title: 'Empresas',
          icon: 'pi pi-building',
          hidden: !verificarPermiso('Empresas.Ver'),
        },
        {
          href: '/agentes',
          title: 'Agentes capacitadores',
          icon: 'pi pi-verified',
          hidden: !verificarPermiso('Agentes.Ver'),
        },
        {
          href: '/sucursales',
          title: 'Sucursales',
          icon: 'pi pi-warehouse',
          hidden: !verificarPermiso('Sucursales.Ver'),
        },
        {
          href: '/cargos',
          title: 'Cargos',
          icon: 'pi pi-flag',
          hidden: !verificarPermiso('Cargos.Ver'),
        },
        {
          href: '/puestos',
          title: 'Puestos',
          icon: 'pi pi-hammer',
          hidden: !verificarPermiso('Puestos.Ver'),
        },
        {
          href: '/centros-costos',
          title: 'Centros de costos',
          icon: 'pi pi-dollar',
          hidden: !verificarPermiso('CentrosCostos.Ver'),
        },
        {
          href: '/ocupaciones',
          title: 'Ocupaciones especificas',
          icon: 'pi pi-briefcase',
          hidden: !verificarPermiso('Ocupaciones.Ver'),
        },
        {
          href: '/areas-tematicas',
          title: 'Areas tematicas',
          icon: 'pi pi-id-card',
          hidden: !verificarPermiso('AreasTematicas.Ver'),
        },
        {
          href: '/modelos',
          title: 'Modelos',
          icon: 'pi pi-desktop',
          hidden: !verificarPermiso('Modelos.Ver'),
        },
        {
          href: '/ordenes',
          title: 'Ordenes de trabajo',
          icon: 'pi pi-wallet',
          hidden: !verificarPermiso('Ordenes.Ver'),
        },
        {
          // Tutoriales en video (Javier, 22-dic-2026)
          href: '/gestion-tutoriales',
          title: 'Tutoriales',
          icon: 'pi pi-video',
          hidden: !verificarPermiso('Tutoriales.Administrar'),
        },
        {
          href: '/reporte-tutoriales',
          title: 'Reporte de tutoriales',
          icon: 'pi pi-chart-bar',
          hidden: !verificarPermiso('Tutoriales.Reporte'),
        },
      ],
    },
    {
      title: 'Capacitacion',
      icon: 'pi pi-bookmark',
      hidden: !verificarSiMostrarCapacitacion(),
      child: [
        {
          href: '/cursos',
          title: 'Cursos',
          icon: 'pi pi-file-check',
          hidden: !verificarPermiso('Cursos.Ver'),
        },
        {
          href: '/clases',
          title: 'Capacitaciones',
          icon: 'pi pi-star',
          hidden: !verificarPermiso('Clases.Ver'),
        },
        {
          href: '/requerimientos',
          title: 'Requerimientos',
          icon: 'pi pi-briefcase',
          hidden: !verificarPermiso('Requerimientos.Ver'),
        },
        {
          // Javier 9-dic-2026: arriba de Consulta Re-Cat, con ícono distinto a la lupa
          href: '/buscador-capacitaciones',
          title: 'Buscador de capacitaciones',
          icon: 'pi pi-filter',
          hidden: !verificarPermiso('BuscadorCapacitaciones.Ver'),
        },
        {
          href: '/consulta-recat',
          title: 'Consulta Re-Cat',
          icon: 'pi pi-search',
          hidden: !verificarPermiso('ConsultaReCat.Ver'),
        },
      ],
    },
    {
      title: 'Mi hospedaje',
      icon: 'pi pi-key',
      href: '/mi-hospedaje',
      hidden: !tieneHospedaje.value,
    },
    {
      title: 'Alimentos y Hospedaje',
      icon: 'pi pi-building',
      href: '/alimentos-hospedaje',
      hidden: !verificarPermiso('AlimentosHospedaje.Ver'),
    },
    {
      title: 'Cotizaciones',
      icon: 'pi pi-file-edit',
      href: '/cotizaciones',
      alias: ['/lista-cotizaciones', '/detalle-cotizacion/:id'],
      hidden: !verificarPermiso('Cotizaciones.Ver'),
    },
  ]
})

const onToggleCollapse = () => {
  collapsed.value = !collapsed.value
}
</script>

<template>
  <sidebar-menu
    :menu="menu"
    :theme="oscuro ? '' : 'white-theme'"
    :hideToggle="false"
    :collapsed="collapsed"
    v-if="autenticado"
    @update:collapsed="onToggleCollapse"
  >
    <!-- <sidebar-menu :menu="menu" :hideToggle="true" v-if="autenticado"> -->
    <template v-slot:header>
      <div class="flex justify-center">
        <img src="/logo.webp" alt="logotipo" class="logo-portal w-[150px]!" />
      </div>
    </template>
    <!-- Cambiar contraseña, Tema y Salir están en el menú de la cuenta (al tocar el nombre, arriba a la derecha) -->
    <template v-slot:toggle-icon>
      <img
        src="/tractor-tire.png"
        alt="close-and-open"
        class="w-10! tire"
        :class="{
          animate__animated: true,
          'rotate-left': collapsed,
          'rotate-right': !collapsed,
        }"
      />
    </template>
  </sidebar-menu>

  <div class="">
    <div
      :class="{
        'body-full': autenticado && !collapsed,
        'body-collapsed': collapsed,
        'pt-2': true,
      }"
    >
      <div class="mt-2" :class="{ 'min-h-[calc(100vh-5rem)] contenido-portal': autenticado }">
        <RouterView />
      </div>
      <PiePortal :fijo="!autenticado" />
    </div>
  </div>

  <AyudaTutorial v-if="autenticado" :activo="autenticado" />
  <v-toast position="bottom-right" group="br" />
</template>

<style scoped>
.tire {
  transition: transform 0.6s ease-in-out;
}

.rotate-left {
  transform: rotate(-360deg);
}

.rotate-right {
  transform: rotate(360deg);
}
</style>
