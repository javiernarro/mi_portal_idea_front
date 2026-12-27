import './assets/main.css'
import './assets/movimiento.css'
import './assets/pulido.css'
import { cargarSesionDelServidor, escucharSalidaEnOtrasPestanas } from './helper/sesionLocal'
import { aplicarTemaDelUsuario } from '@/composables/useModoOscuro'
import { registrarProgresoAxios } from './helper/progreso'
import { api_mi_portal } from './api'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import { VueQueryPlugin } from '@tanstack/vue-query'
import VueSidebarMenu from 'vue-sidebar-menu'
import Aura from '@primeuix/themes/aura'
import { definePreset } from '@primeuix/themes'
import 'primeicons/primeicons.css'
import 'vue-sidebar-menu/dist/vue-sidebar-menu.css'
import { OhVueIcon, addIcons } from 'oh-vue-icons'
import Particles from '@tsparticles/vue3'
import { loadSlim } from '@tsparticles/slim'
import {
  FaUsers,
  FaUserGraduate,
  FaAddressBook,
  FaBook,
  RiShutDownLine,
  FaHome,
  FaExclamationTriangle,
  FaAddressCard,
  FaBriefcase,
  FaMapMarkerAlt,
  FaBuilding,
  FaWarehouse,
  FaMapMarkedAlt,
  FaRegularNewspaper,
  FaHardHat,
  FaBarcode,
  FaAngleRight,
  FaAngleLeft,
  FaFileExcel,
  FaFileWord,
  FaFilePdf,
} from 'oh-vue-icons/icons'
import 'animate.css'

import {
  AutoComplete,
  Badge,
  Button,
  Card,
  Checkbox,
  Column,
  ConfirmationService,
  ConfirmDialog,
  DataTable,
  DatePicker,
  Dialog,
  Drawer,
  Fieldset,
  FileUpload,
  FloatLabel,
  IconField,
  InputIcon,
  InputNumber,
  InputText,
  Menubar,
  MultiSelect,
  OrganizationChart,
  Password,
  Popover,
  ProgressSpinner,
  Ripple,
  ScrollPanel,
  Select,
  Skeleton,
  SplitButton,
  StyleClass,
  Tag,
  Textarea,
  Toast,
  ToastService,
  ToggleSwitch,
} from 'primevue'
import { TooltipPortal } from '@/helper/tooltip'

import App from './App.vue'
import router from './router'
import '@/composables/useModoOscuro'

addIcons(
  FaUsers,
  FaUserGraduate,
  FaAddressBook,
  FaBook,
  FaHome,
  RiShutDownLine,
  FaExclamationTriangle,
  FaAddressCard,
  FaBriefcase,
  FaMapMarkerAlt,
  FaBuilding,
  FaWarehouse,
  FaMapMarkedAlt,
  FaRegularNewspaper,
  FaHardHat,
  FaBarcode,
  FaAngleRight,
  FaAngleLeft,
  FaFileExcel,
  FaFileWord,
  FaFilePdf,
)

// Definir preset personalizado con colores primarios
// Mejora visual (Javier, 22-dic-2026): el color primario de botones y controles es el azul de la marca #283d98.
// En modo oscuro PrimeVue usa el tono 400 (#8ea0f0, el mismo acento que ya usa el portal en oscuro).
const MiTemaPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#eef1fc',
      100: '#dde3f9',
      200: '#c2cbf5',
      300: '#a7b5f2',
      400: '#8ea0f0',
      500: '#283d98', // azul de la marca
      600: '#22348a',
      700: '#1d2c77',
      800: '#182463',
      900: '#131c4f',
      950: '#0c1233',
    },
  },
})

const app = createApp(App)

app.use(VueSidebarMenu)

app.use(PrimeVue, {
  theme: {
    preset: MiTemaPreset,
    options: {
      prefix: 'my',
      darkModeSelector: '.app-dark',
      cssLayer: false,
    },
  },
  // Javier (23-dic-2026): calendarios y textos de los componentes en español en todo el portal
  locale: {
    dayNames: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    dayNamesShort: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
    dayNamesMin: ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'],
    monthNames: [
      'Enero',
      'Febrero',
      'Marzo',
      'Abril',
      'Mayo',
      'Junio',
      'Julio',
      'Agosto',
      'Septiembre',
      'Octubre',
      'Noviembre',
      'Diciembre',
    ],
    monthNamesShort: [
      'ene',
      'feb',
      'mar',
      'abr',
      'may',
      'jun',
      'jul',
      'ago',
      'sep',
      'oct',
      'nov',
      'dic',
    ],
    firstDayOfWeek: 1,
    today: 'Hoy',
    clear: 'Limpiar',
    weekHeader: 'Sem',
    chooseDate: 'Elegir fecha',
    emptyMessage: 'Sin resultados',
    emptySearchMessage: 'Sin resultados',
    emptyFilterMessage: 'Sin resultados',
    searchMessage: '{0} resultados',
    selectionMessage: '{0} seleccionados',
    emptySelectionMessage: 'Nada seleccionado',
    accept: 'Sí',
    reject: 'No',
    cancel: 'Cancelar',
    choose: 'Elegir',
    upload: 'Subir',
    noFileChosenMessage: 'Ningún archivo elegido',
  },
})
app.use(Particles, {
  init: async (engine) => {
    // await loadFull(engine); // you can load the full tsParticles library from "tsparticles" if you need it
    await loadSlim(engine) // or you can load the slim version from "@tsparticles/slim" if don't need Shapes or Animations
  },
})

app.directive('tooltip', TooltipPortal)
app.directive('styleclass', StyleClass)
app.directive('ripple', Ripple)

VueQueryPlugin.install(app, {
  queryClientConfig: {
    defaultOptions: {
      queries: {
        gcTime: 0,
        refetchOnWindowFocus: false,
        retry: 2,
      },
    },
  },
})

app.use(ToastService)
app.use(ConfirmationService)

app.component('v-icon', OhVueIcon)
app.component('v-toast', Toast)
app.component('v-card', Card)
app.component('v-button', Button)
app.component('v-password', Password)
app.component('v-datatable', DataTable)
app.component('v-column', Column)
app.component('v-drawer', Drawer)
app.component('v-dialog', Dialog)
app.component('v-inputtext', InputText)
app.component('v-datepicker', DatePicker)
app.component('v-select', Select)
app.component('v-skeleton', Skeleton)
app.component('v-textarea', Textarea)
app.component('v-confirmdialog', ConfirmDialog)
app.component('v-tag', Tag)
app.component('v-menubar', Menubar)
app.component('v-progressspinner', ProgressSpinner)
app.component('v-organizationchart', OrganizationChart)
app.component('v-multiselect', MultiSelect)
app.component('v-autocomplete', AutoComplete)
app.component('v-fieldset', Fieldset)
app.component('v-toggleswitch', ToggleSwitch)
app.component('v-inputnumber', InputNumber)
app.component('v-splitbutton', SplitButton)
app.component('v-checkbox', Checkbox)
app.component('v-iconfield', IconField)
app.component('v-inputicon', InputIcon)
app.component('v-badge', Badge)
app.component('v-scrollpanel', ScrollPanel)
app.component('v-popover', Popover)
app.component('v-floatlabel', FloatLabel)
app.component('v-fileupload', FileUpload)

app.use(createPinia())

// Barra fina de progreso: cuenta las consultas al servidor (no cambia sus respuestas)
registrarProgresoAxios(api_mi_portal)

// Revisión F12 (16-dic-2026): antes de abrir cualquier pantalla se pide la sesión al servidor
// (el navegador ya no guarda perfil ni permisos)
const iniciar = async () => {
  await cargarSesionDelServidor()
  aplicarTemaDelUsuario()
  app.use(router)
  app.mount('#app')
}
void iniciar()

// P1: al salir (o cerrarse la sesión) en una pestaña, las demás pestañas del portal también se cierran
escucharSalidaEnOtrasPestanas(() => {
  if (window.location.pathname !== '/') window.location.assign('/')
})
