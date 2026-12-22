import { leerSesion } from '@/helper/sesionLocal'

// Revisión F12 (16-dic-2026): los permisos vienen del servidor y viven solo en memoria (ver sesionLocal.ts)
export const verificarPermiso = (permiso: string) =>
  !!leerSesion()?.data.perfil.perfilesPermisos.some((x) => x.permiso.nombre === permiso)

export const verificarSiMostrarGestion = () => {
  const empleados = verificarPermiso('Empleados.Ver')
  const perfiles = verificarPermiso('Perfiles.Ver')
  const ubicaciones = verificarPermiso('Ubicaciones.Ver')
  const departamentos = verificarPermiso('Departamentos.Ver')
  const empresas = verificarPermiso('Empresas.Ver')
  const sucursales = verificarPermiso('Sucursales.Ver')
  const cargos = verificarPermiso('Cargos.Ver')
  const centrosCostos = verificarPermiso('CentrosCostos.Ver')
  const ocupacionesEspecificas = verificarPermiso('Ocupaciones.Ver')
  const areasTematicas = verificarPermiso('AreasTematicas.Ver')
  const modelos = verificarPermiso('Modelos.Ver')
  const ordenes = verificarPermiso('Ordenes.Ver')
  const agentes = verificarPermiso('Agentes.Ver')
  const tutoriales = verificarPermiso('Tutoriales.Administrar') || verificarPermiso('Tutoriales.Reporte')

  if (
    empleados ||
    perfiles ||
    ubicaciones ||
    departamentos ||
    empresas ||
    sucursales ||
    cargos ||
    centrosCostos ||
    ocupacionesEspecificas ||
    areasTematicas ||
    modelos ||
    ordenes ||
    agentes ||
    tutoriales
  ) {
    return true
  }
  return false
}

export const verificarSiMostrarCapacitacion = () => {
  const cursos = verificarPermiso('Cursos.Ver')
  const clases = verificarPermiso('Clases.Ver')
  const requerimientos = verificarPermiso('Requerimientos.Ver')
  const consultaReCat = verificarPermiso('ConsultaReCat.Ver')
  const buscador = verificarPermiso('BuscadorCapacitaciones.Ver')

  if (cursos || clases || requerimientos || consultaReCat || buscador) {
    return true
  }
  return false
}

/** true si la sesión es del perfil ADMIN (Administrador). */
export const esAdmin = () => {
  return leerSesion()?.data.perfil.nombre === 'ADMIN'
}
