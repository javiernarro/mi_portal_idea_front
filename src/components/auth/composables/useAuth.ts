import { useMutation } from '@tanstack/vue-query'
import { borrarSesion, guardarSesion, refrescarSesion } from '@/helper/sesionLocal'
import { auth, salir } from '../services/auth'
import type { AxiosError } from 'axios'
import { useAuthStore } from '@/stores/auth'
import { storeToRefs } from 'pinia'
import { useToast } from 'primevue'
import type { IErrors } from '@/interfaces/errors'
import router from '@/router'
import type { IAuthResponse } from '../interfaces/authResponse'
import { computed } from 'vue'
import { pregunta } from '@/helper/mensajes'
import Swal from '@/helper/swal'
import { aplicarTemaDelUsuario, restablecerTemaClaro } from '@/composables/useModoOscuro'
import { mostrarPantallaEntrada, ocultarPantallaEntrada } from '@/helper/pantallaEntrada'
import { olvidarEfectoTemporada } from '@/components/inicio/efectos/temporadas'

const useAuth = () => {
  const authStore = useAuthStore()
  const { autenticado } = storeToRefs(authStore)
  const toast = useToast()

  const authMutation = useMutation({
    mutationKey: ['auth'],
    mutationFn: auth,
    onMutate: () => {
      toast.add({
        severity: 'info',
        summary: 'Accediendo',
        detail: 'Accediendo',
        group: 'br',
        life: 3000,
      })
    },
    onSuccess: async (payload: IAuthResponse) => {
      toast.add({
        severity: 'success',
        summary: 'Acceso',
        detail: 'Acceso autorizado',
        group: 'br',
        life: 3000,
      })
      guardarSesion(payload)
      // Animación de temporada de Inicio: encendida en cada inicio de sesión (Javier, 27-dic-2026)
      olvidarEfectoTemporada()
      // El aviso de videos obligatorios vuelve a salir en cada inicio de sesión
      try {
        sessionStorage.removeItem('tutoriales-aviso-obligatorio')
      } catch {
        /* sin almacenamiento */
      }
      // Tutoriales (22-dic-2026): el estado de tutoriales viene de GET /sesion
      if (!payload.debeCambiarPassword) await refrescarSesion()
      aplicarTemaDelUsuario()
      // Punto 10: primero cambia la contraseña que le asignó el Administrador
      if (payload.debeCambiarPassword) {
        router.push('/cambiar-password')
        return
      }
      // Pantalla de entrada con el logo: solo al iniciar sesión, mientras se abre el portal
      mostrarPantallaEntrada()
      // Si llegó escaneando el QR de Caseta, vuelve a Mi hospedaje
      router
        .push(sessionStorage.getItem('ah-caseta') ? '/mi-hospedaje' : '/home')
        .finally(ocultarPantallaEntrada)
    },
    onError: (error: AxiosError) => {
      const data = error.response?.data as IErrors
      toast.add({
        severity: 'error',
        summary: 'Error de acceso',
        detail: data.errors[0]?.message,
        group: 'br',
        life: 3000,
      })
    },
  })

  /** true si el servidor cerró la sesión (o ya no existía: 401). */
  const cerrarEnServidor = async () => {
    try {
      await salir()
      return true
    } catch (e) {
      return (e as AxiosError)?.response?.status === 401
    }
  }

  const logout = () => {
    pregunta('¿Deseas salir del sistema?', '', 'Aceptar').then(async () => {
      // Punto 12: cierra la sesión también en el servidor. Si el servidor no confirma, se avisa y se
      // puede reintentar: la sesión sigue abierta en el servidor aunque la página salga (B-102).
      while (!(await cerrarEnServidor())) {
        const r = await Swal.fire({
          titleText: 'No se pudo cerrar la sesión en el servidor',
          text: 'Tu sesión podría seguir abierta en esta computadora. Revisa tu conexión y vuelve a intentarlo. Si sales de todos modos, cierra el navegador al terminar.',
          icon: 'warning',
          showCancelButton: true,
          confirmButtonColor: '#283d98',
          cancelButtonColor: '#d33',
          confirmButtonText: 'Reintentar',
          cancelButtonText: 'Salir de todos modos',
          allowOutsideClick: false,
        })
        if (!r.isConfirmed) break
      }
      borrarSesion()
      // El código de Caseta guardado no debe pasar a la siguiente cuenta que entre en esta pestaña
      sessionStorage.removeItem('ah-caseta')
      restablecerTemaClaro()
      authStore.setAutenticado(false)
      router.push('/')
    })
  }

  return {
    autenticado,

    isPending: computed(() => authMutation.isPending.value),

    authMutation,
    logout,
  }
}

export default useAuth
