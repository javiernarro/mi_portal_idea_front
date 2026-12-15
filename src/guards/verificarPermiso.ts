import type { IEmpleado } from '@/components/empleado/interfaces/empleado'

export const verificarPermiso = (permiso: string) => {
  const storage = localStorage.getItem('empleado')
  if (storage === null) {
    return false
  }
  const data = JSON.parse(storage || '').data as IEmpleado
  const permisos = data.perfil.perfilesPermisos
  const verificar = permisos.find((x) => x.permiso!.nombre === permiso)
  if (verificar === undefined) {
    return false
  }
  return true
}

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
    agentes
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
  try {
    return JSON.parse(localStorage.getItem('empleado') || 'null')?.data?.perfil?.nombre === 'ADMIN'
  } catch {
    return false
  }
}
