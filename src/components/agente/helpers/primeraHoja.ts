// Dibuja la primera hoja del PDF en un canvas (solo para indicar con un clic dónde va cada firma
// cuando el nombre del representante no se pudo leer, p. ej. un PDF escaneado). Se carga solo si se necesita.
export const dibujarPrimeraHoja = async (archivo: File, canvas: HTMLCanvasElement, anchoMax = 700) => {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const tarea = pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()), isEvalSupported: false })
  try {
    const doc = await tarea.promise
    const hoja = await doc.getPage(1)
    const base = hoja.getViewport({ scale: 1 })
    const vista = hoja.getViewport({ scale: anchoMax / base.width })
    canvas.width = Math.floor(vista.width)
    canvas.height = Math.floor(vista.height)
    await hoja.render({ canvas, viewport: vista }).promise
  } finally {
    await tarea.destroy()
  }
}

/** Número de hojas de un PDF (para ubicar una hoja cuando se juntan varios PDF en una carga). */
export const contarHojas = async (archivo: File) => {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const tarea = pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()), isEvalSupported: false })
  try {
    return (await tarea.promise).numPages
  } finally {
    await tarea.destroy()
  }
}
