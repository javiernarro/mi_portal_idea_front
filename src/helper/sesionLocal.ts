/* eslint-disable @typescript-eslint/no-explicit-any */
// Lote 2 de seguridad: el navegador guarda lo mínimo para pintar menús y nombre (lo que se ve con F12).
// Sin CURP, RFC, correo, teléfono ni otros datos personales. Los permisos reales los revisa el servidor.
const CLAVE = 'empleado'

export const sesionMinima = (payload: any) => {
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
  }
}

export const guardarSesion = (payload: unknown) => {
  localStorage.setItem(CLAVE, JSON.stringify(sesionMinima(payload)))
}

/** Al abrir el portal: si quedó guardada una sesión completa de una versión anterior, se reduce. */
export const minimizarSesionGuardada = () => {
  try {
    const guardado = localStorage.getItem(CLAVE)
    if (guardado) localStorage.setItem(CLAVE, JSON.stringify(sesionMinima(JSON.parse(guardado))))
  } catch {
    /* sin acceso a localStorage o dato dañado: se deja como está */
  }
}
