/* eslint-disable @typescript-eslint/no-explicit-any */
import { api_mi_portal } from '@/api'

// Revisión F12 (Javier, 16-dic-2026, punto 4): el perfil y los permisos ya NO se guardan en el navegador
// (localStorage/sessionStorage). Viven solo en la memoria de la página y, al abrirla o recargarla, se piden
// al servidor (GET /sesion) con la cookie HttpOnly de la sesión. Si alguien los cambia con F12, se corrigen
// al recargar; de cualquier forma el servidor revisa los permisos reales en cada petición.
const CLAVE_ANTERIOR = 'empleado' // versiones anteriores la guardaban en localStorage
const CANAL = 'mi-portal-sesion'

export interface Sesion {
  data: {
    id: number
    primerNombre: string | null
    segundoNombre: string | null
    apellidoPaterno: string | null
    apellidoMaterno: string | null
    perfil: { nombre: string | null; perfilesPermisos: { permiso: { nombre: string } }[] }
  }
  debeCambiarPassword: boolean
  tema: 'claro' | 'oscuro'
}

let sesion: Sesion | null = null

export const sesionMinima = (payload: any): Sesion => {
  const d = payload?.data ?? {}
  return {
    data: {
      id: d.id,
      primerNombre: d.primerNombre ?? null,
      segundoNombre: d.segundoNombre ?? null,
      apellidoPaterno: d.apellidoPaterno ?? null,
      apellidoMaterno: d.apellidoMaterno ?? null,
      perfil: {
        nombre: d.perfil?.nombre ?? null,
        perfilesPermisos: (d.perfil?.perfilesPermisos ?? [])
          .map((x: any) => ({ permiso: { nombre: x?.permiso?.nombre } }))
          .filter((x: any) => typeof x.permiso.nombre === 'string'),
      },
    },
    debeCambiarPassword: !!payload?.debeCambiarPassword,
    tema: payload?.tema === 'oscuro' ? 'oscuro' : 'claro',
  }
}

/** La sesión abierta (en memoria) o null. */
export const leerSesion = (): Sesion | null => sesion

export const guardarSesion = (payload: unknown) => {
  sesion = sesionMinima(payload)
}

export const actualizarSesion = (cambios: Partial<Sesion>) => {
  if (sesion) sesion = { ...sesion, ...cambios }
}

/** Al salir o al cerrarse la sesión. Avisa a las otras pestañas del portal para que también salgan. */
export const borrarSesion = (avisarPestanas = true) => {
  const habia = sesion !== null
  sesion = null
  if (habia && avisarPestanas) {
    try {
      const c = new BroadcastChannel(CANAL)
      c.postMessage('salir')
      c.close()
    } catch {
      /* navegador sin BroadcastChannel */
    }
  }
}

/** P1: al salir en una pestaña, las demás pestañas del portal también salen. */
export const escucharSalidaEnOtrasPestanas = (alSalir: () => void) => {
  try {
    new BroadcastChannel(CANAL).onmessage = (e) => {
      if (e.data === 'salir') {
        sesion = null
        alSalir()
      }
    }
  } catch {
    /* navegador sin BroadcastChannel */
  }
}

/** Al abrir o recargar el portal: pide la sesión al servidor (sin sesión, queda vacía). */
export const cargarSesionDelServidor = async () => {
  try {
    // Lo que guardaban versiones anteriores ya no se usa: se borra
    localStorage.removeItem(CLAVE_ANTERIOR)
  } catch {
    /* sin acceso a localStorage */
  }
  try {
    const { data } = await api_mi_portal.get('/sesion')
    sesion = sesionMinima(data)
  } catch {
    sesion = null
  }
  return sesion
}
