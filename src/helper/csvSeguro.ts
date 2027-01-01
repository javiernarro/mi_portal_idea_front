// Exportación a CSV (decisión de Javier, 1-ene-2027): un texto que empieza con =, +, -, @, tabulador o
// retorno de carro se abriría en Excel como fórmula. Se le antepone un apóstrofo para que se vea como texto.
export const valorCsvSeguro = (valor: unknown) => {
  if (typeof valor !== 'string') return valor
  return /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor
}

/** Para la propiedad exportFunction de las tablas de PrimeVue. */
export const exportarSeguro = ({ data, field }: { data: Record<string, unknown>; field: string }) =>
  valorCsvSeguro(data?.[field])
