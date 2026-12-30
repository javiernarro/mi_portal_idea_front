/* eslint-disable @typescript-eslint/no-explicit-any */
import { api_mi_portal } from '@/api'

// Revisión F12 (Javier, 16-dic-2026, punto 4): el perfil y los permisos ya NO se guardan en el navegador
// (localStorage/sessionStorage). Viven solo en la memoria de la página y, al abrirla o recargarla, se piden
// al servidor (GET /sesion) con la cookie HttpOnly de la sesión. Si alguien los cambia con F12, se corrigen
// al recargar; de cualquier forma el servidor revisa los permisos reales en cada petición.
const CLAVE_ANTERIOR = 'empleado' // versiones anteriores la guardaban en localStorage
const CANAL = 'mi-portal-sesion'
// Esperas (ms) entre reintentos de GET /sesion cuando no hay respuesta del servidor
const ESPERAS_REINTENTO = [500, 1500]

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
  /** Tutoriales (22-dic-2026): falta la inducción; todo el portal lleva a Tutoriales. */
  tutorialesPendientes: boolean
  /** Funciones bloqueadas por una novedad obligatoria sin aprobar: permiso y video que la explica. */
  funcionesEnTutorial: { permiso: string; videoId: number }[]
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
    tutorialesPendientes: !!payload?.tutorialesPendientes,
    funcionesEnTutorial: (Array.isArray(payload?.funcionesEnTutorial) ? payload.funcionesEnTutorial : [])
      .filter((f: any) => typeof f?.permiso === 'string' && Number.isInteger(f?.videoId))
      .map((f: any) => ({ permiso: f.permiso, videoId: f.videoId })),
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
  // El código de Caseta de Alimentos y Hospedaje no debe quedar para la siguiente persona (cualquier forma de salir)
  try {
    sessionStorage.removeItem('ah-caseta')
  } catch {
    /* sin almacenamiento */
  }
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
        borrarSesion(false)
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
  // Si falla la conexión (sin respuesta del servidor) se reintenta antes de mandar al inicio de sesión,
  // para que un corte breve de red no parezca una sesión cerrada. Si el servidor responde (p. ej. 401),
  // no se reintenta.
  for (let intento = 0; intento < ESPERAS_REINTENTO.length + 1; intento++) {
    try {
      const { data } = await api_mi_portal.get('/sesion')
      sesion = sesionMinima(data)
      return sesion
    } catch (error: any) {
      sesion = null
      if (error?.response || intento === ESPERAS_REINTENTO.length) break
      await new Promise((r) => setTimeout(r, ESPERAS_REINTENTO[intento]))
    }
  }
  return sesion
}

/** Vuelve a pedir la sesión (tutoriales, permisos) sin perder la actual si el servidor no responde. */
export const refrescarSesion = async () => {
  try {
    const { data } = await api_mi_portal.get('/sesion')
    sesion = sesionMinima(data)
  } catch {
    /* se queda la sesión que ya se tenía; el servidor revisa todo en cada petición */
  }
  return sesion
}
