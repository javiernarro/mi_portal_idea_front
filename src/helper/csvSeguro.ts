// Exportación a CSV (decisión de Javier, 1-ene-2027): un texto que empieza con =, +, -, @, tabulador o
// retorno de carro se abriría en Excel como fórmula. Se le antepone un apóstrofo para que se vea como texto.
export const valorCsvSeguro = (valor: unknown) => {
  if (typeof valor !== 'string') return valor
  return /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor
}

/**
 * Para la propiedad exportFunction de las tablas de PrimeVue. PrimeVue pasa en `data` el valor de la celda
 * (no el renglón) y, con exportFunction, no duplica las comillas: aquí se hace.
 */
export const exportarSeguro = ({ data }: { data: unknown; field?: string }) => {
  const v = valorCsvSeguro(data)
  return v === null || v === undefined ? '' : String(v).replace(/"/g, '""')
}
