import type { INotificacion } from './servicios'

// Bloques por tipo de notificación (el tipo empieza con la categoría: "hospedaje.llegada", "cursos.inscripcion"...)
// Cada bloque usa el mismo ícono que su sección en el menú del portal.
const CATEGORIAS = [
  // Javier (2-ene-2027): la agenda que una cotización aparta al instructor va en su propia sección, siempre arriba
  { clave: 'cotizacion', titulo: 'Agenda por cotización', icono: 'pi pi-calendar' },
  { clave: 'hospedaje', titulo: 'Hospedaje y alimentos', icono: 'pi pi-building' },
  { clave: 'cursos', titulo: 'Cursos e inscripciones', icono: 'pi pi-star' },
  { clave: 'instructores', titulo: 'Instructores', icono: 'pi pi-graduation-cap' },
  // Alertas de seguridad (solo las recibe el Administrador): bloqueos, dos dispositivos, descargas, reactivaciones
  { clave: 'seguridad', titulo: 'Seguridad', icono: 'pi pi-shield' },
] as const
const OTRAS = { clave: 'otras', titulo: 'Otras', icono: 'pi pi-inbox' }

export const agruparNotificaciones = (lista: INotificacion[]) => {
  const grupos = [...CATEGORIAS, OTRAS].map((c) => ({
    ...c,
    items: [] as INotificacion[],
  }))
  for (const n of lista) {
    const clave = n.tipo.split('.')[0]
    ;(grupos.find((g) => g.clave === clave) ?? grupos[grupos.length - 1]!).items.push(n)
  }
  // Los avisos fijos van primero en su bloque. Arriba de todo va la agenda por cotización y luego los bloques con fijos
  const prioridad = (g: { clave: string; items: INotificacion[] }) =>
    g.clave === 'cotizacion' ? 2 : Number(g.items.some((n) => n.fija))
  for (const g of grupos) g.items.sort((a, b) => Number(!!b.fija) - Number(!!a.fija))
  return grupos.filter((g) => g.items.length).sort((a, b) => prioridad(b) - prioridad(a))
}

/** Tono de cada aviso para su ícono y color (Javier, 2-ene-2027: refresco de la campana). */
export type Tono = 'accion' | 'exito' | 'alerta' | 'info'

const EXITO = ['cotizacion.firme', 'cursos.calificada', 'cursos.inscripcion', 'hospedaje.asignado']
const ALERTA = ['cotizacion.liberada', 'cursos.cancelada', 'hospedaje.cancelado', 'hospedaje.intento']

export const tonoNotificacion = (n: INotificacion, pideAccion: boolean): Tono => {
  if (n.tipo.startsWith('seguridad.')) return 'alerta'
  if (pideAccion || n.tipo === 'cotizacion.tentativa' || n.tipo.startsWith('cotizaciones.')) return 'accion'
  if (EXITO.includes(n.tipo)) return 'exito'
  if (ALERTA.includes(n.tipo)) return 'alerta'
  return 'info'
}
