// Valores con que abre "Crear capacitación" (Javier, 9-dic-2026): los más comunes en capacitaciones internas.
// Son ids de los catálogos de la base (iguales en te5t y producción). Se pueden cambiar en el formulario.
export const VALORES_INICIALES_CLASE = {
  empresa: { id: 4, nombre: 'KOMATSU MAQUINARIAS MEXICO' },
  division: 'servicios',
  tipoCapacitacion: 'interno',
  modalidad: 'presencial',
  ubicacion: { id: 1, nombre: 'CENTRO DE ENTRENAMIENTO SALTILLO' },
  ocupacion: { id: 17, nombre: '4.1 MECANICA' },
  areaTematica: { id: 5, nombre: '1000 PRODUCCION GENERAL' },
  // Solo el id: el nombre se pide a la API con la sesión iniciada (no queda escrito en la página publicada)
  representanteEmpresa: { id: 19 },
  representanteEmpleados: { id: 20 },
} as const
