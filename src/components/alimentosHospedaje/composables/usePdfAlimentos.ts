import type { Content, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces'
import { cargarPdfMake } from '@/helper/cargarPdfMake'
import type {
  IFueraServicio,
  IServicio,
  ISolicitudDetalle,
  TiempoComida,
} from '../interfaces/alimentosHospedaje'
import { DIAS_CORTOS, diaSemana, fechaCorta, fechaLarga, sumarDias } from '../helpers/fechas'

// Mismos colores que los demás PDF del portal
const AZUL = '#0e1371'
const GRIS = '#6b7280'
const TIEMPOS: TiempoComida[] = ['DES', 'COM', 'CEN']

const encabezado = (titulo: string, subtitulo: string): Content => ({
  table: {
    widths: ['*'],
    body: [
      [
        {
          stack: [
            { text: titulo, bold: true, fontSize: 11 },
            { text: subtitulo, fontSize: 8, margin: [0, 2, 0, 0] },
          ],
          color: 'white',
          fillColor: AZUL,
          margin: [6, 4, 6, 4],
        },
      ],
    ],
  },
  layout: 'noBorders',
  margin: [0, 0, 0, 8],
})

const celda = (text: string | number, extra: Record<string, unknown> = {}): TableCell => ({
  text: String(text),
  fontSize: 6.5,
  ...extra,
})

const marcas = (servicios: IServicio[], fechas: string[]) =>
  fechas.flatMap((f) =>
    TIEMPOS.map((t) =>
      celda(servicios.some((s) => s.fecha === f && s.tiempo === t) ? 'x' : '', {
        alignment: 'center',
      }),
    ),
  )

/** Solicitud de alimentos en PDF: mismas columnas que la plantilla (domingo a viernes; sábado si se pidió). */
export const pdfSolicitud = async (s: ISolicitudDetalle) => {
  const todos = [
    ...s.huespedes.flatMap((h) => h.servicios),
    ...s.comensales.flatMap((c) => c.servicios),
  ]
  const fechas = s.fechas.filter((f, i) => i < 6 || todos.some((x) => x.fecha === f))
  const encabezados: TableCell[][] = [
    [
      celda('HAB', { bold: true, rowSpan: 2 }),
      celda('CAMA', { bold: true, rowSpan: 2 }),
      celda('NOMBRE', { bold: true, rowSpan: 2 }),
      celda('SUCURSAL', { bold: true, rowSpan: 2 }),
      celda('CENTRO DE COSTOS', { bold: true, rowSpan: 2 }),
      ...fechas.flatMap((f) => [
        celda(`${DIAS_CORTOS[diaSemana(f)]} ${fechaCorta(f)}`, {
          bold: true,
          colSpan: 3,
          alignment: 'center',
        }),
        '',
        '',
      ]),
    ],
    [
      '',
      '',
      '',
      '',
      '',
      ...fechas.flatMap(() => TIEMPOS.map((t) => celda(t, { bold: true, alignment: 'center' }))),
    ],
  ]
  const filas: TableCell[][] = s.huespedes.map((h) => [
    celda(
      h.tipoHab === 'vip' ? h.habitacion.replace(/^VIP\s*/i, '') : h.habitacion.replace(/\D+/g, ''),
    ),
    celda(h.tipoHab === 'vip' ? '' : h.cama),
    celda(h.nombre),
    celda(h.sucursal),
    celda(h.ccClave),
    ...marcas(h.servicios, fechas),
  ])
  const comensales: TableCell[][] = s.comensales.map((c) => [
    celda(c.esInstructor ? 'Instructor' : 'Sin hospedaje', { colSpan: 2, color: GRIS }),
    '',
    celda(c.nombre),
    celda(c.sucursal),
    celda(c.ccClave),
    ...marcas(c.servicios, fechas),
  ])
  const total = (f: string, t: TiempoComida) =>
    todos.filter((x) => x.fecha === f && x.tiempo === t).length
  const totales: TableCell[] = [
    celda('TOTAL', { bold: true, colSpan: 5 }),
    '',
    '',
    '',
    '',
    ...fechas.flatMap((f) =>
      TIEMPOS.map((t) => celda(total(f, t), { bold: true, alignment: 'center' })),
    ),
  ]
  const vacio = (texto: string): TableCell[] => [
    celda(texto, { colSpan: 5 + fechas.length * 3, color: GRIS, italics: true }),
    ...Array(4 + fechas.length * 3).fill(''),
  ]
  const separador: TableCell[] = [
    celda('ALIMENTOS ADICIONALES SIN HOSPEDAJE', {
      bold: true,
      color: 'white',
      fillColor: AZUL,
      colSpan: 5 + fechas.length * 3,
    }),
    ...Array(4 + fechas.length * 3).fill(''),
  ]
  const doc: TDocumentDefinitions = {
    pageSize: 'LETTER',
    pageOrientation: 'landscape',
    pageMargins: [24, 24, 24, 24],
    info: { title: s.folio },
    content: [
      encabezado(
        'RELACIÓN DE ALIMENTOS CENTRO DE ENTRENAMIENTO',
        `${s.folio} · ${s.grupo} · Semana del ${fechaLarga(s.semanaInicio)} al ${fechaLarga(sumarDias(s.semanaInicio, 6))}`,
      ),
      {
        table: {
          headerRows: 2,
          widths: [22, 22, '*', 60, 50, ...fechas.flatMap(() => [14, 14, 14])],
          body: [
            ...encabezados,
            ...(filas.length ? filas : [vacio('Sin huéspedes en esta semana.')]),
            separador,
            ...(comensales.length ? comensales : [vacio('Sin comensales adicionales.')]),
            totales,
          ],
        },
        layout: {
          hLineWidth: () => 0.5,
          vLineWidth: () => 0.5,
          hLineColor: () => '#c5c9dc',
          vLineColor: () => '#c5c9dc',
          fillColor: (i: number) => (i < 2 ? '#eef0f6' : null),
        },
      },
    ],
    defaultStyle: { fontSize: 7 },
  }
  const pdfMake = await cargarPdfMake()
  pdfMake.createPdf(doc).download(`${s.folio}.pdf`)
}

export const pdfFueraServicio = async (r: IFueraServicio) => {
  const doc: TDocumentDefinitions = {
    pageSize: 'LETTER',
    pageMargins: [36, 36, 36, 36],
    info: { title: r.nombre },
    content: [
      encabezado(
        'CAMAS FUERA DE SERVICIO',
        `Semana del ${fechaLarga(r.semanaInicio)} al ${fechaLarga(sumarDias(r.semanaInicio, 6))}`,
      ),
      r.filas.length
        ? {
            table: {
              headerRows: 1,
              widths: [80, 40, 55, 55, '*', 80],
              body: [
                ['Habitación', 'Cama', 'Desde', 'Hasta', 'Motivo', 'Registró'].map((h) =>
                  celda(h, { bold: true, fontSize: 8, color: GRIS }),
                ),
                ...r.filas.map((f) =>
                  [
                    f.habitacion,
                    f.camaId ? String(f.cama) : 'Toda',
                    fechaCorta(f.desde),
                    fechaCorta(f.hasta),
                    f.motivo,
                    f.registro,
                  ].map((t) => celda(t, { fontSize: 8 })),
                ),
              ],
            },
            layout: 'lightHorizontalLines',
          }
        : { text: 'Sin camas fuera de servicio esta semana.', color: GRIS, italics: true },
    ],
  }
  const pdfMake = await cargarPdfMake()
  pdfMake.createPdf(doc).download(`${r.nombre}.pdf`)
}

/** Hoja para imprimir y colocar en Caseta: un solo QR para llegada y salida. */
// Hoja del QR de Caseta (Refero, Javier 23-dic-2026): logo IDEA arriba, marco azul alrededor del QR,
// cuatro pasos numerados en una fila y franja azul inferior con la regla de Caseta y la vigencia.
// El QR es el mismo de siempre (misma liga); solo cambia la presentación de la hoja.
const MARCA = '#283d98'
const fechaCortaAnio = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-')
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
  return `${Number(d)}-${meses[Number(m) - 1]}-${y}`
}
const logoIdea = async () => {
  try {
    const r = await fetch('/logo-idea.svg')
    return r.ok ? await r.text() : null
  } catch {
    return null
  }
}

export const docQrCaseta = async (url: string, vence?: string | null): Promise<TDocumentDefinitions> => {
  const svg = await logoIdea()
  const ANCHO = 612 // carta, en puntos
  const LADO_QR = 330
  const MARCO = LADO_QR + 36
  const pasos = ['Escanea con la cámara', 'Entra con tu usuario', 'Permite la ubicación', 'Toca Llegada o Salida']
  const franja = `Solo funciona en Caseta y con tu propia reserva${vence ? ` · Vigente hasta el ${fechaCortaAnio(vence)}` : ''}`
  return {
    pageSize: 'LETTER',
    pageMargins: [48, 48, 48, 80],
    info: { title: 'QR Caseta' },
    content: [
      ...(svg ? [{ svg, width: 120, alignment: 'center' as const, margin: [0, 0, 0, 10] as [number, number, number, number] }] : []),
      {
        text: 'CENTRO DE ENTRENAMIENTO · HOSPEDAJE',
        alignment: 'center',
        fontSize: 10,
        color: GRIS,
        characterSpacing: 1.5,
      },
      {
        text: 'Registra tu llegada y salida',
        alignment: 'center',
        fontSize: 22,
        bold: true,
        color: MARCA,
        margin: [0, 8, 0, 18],
      },
      // Marco azul con esquinas redondeadas y el QR al centro
      {
        canvas: [{ type: 'rect', x: (ANCHO - 96 - MARCO) / 2, y: 0, w: MARCO, h: MARCO, r: 18, lineWidth: 3, lineColor: MARCA }],
      },
      { qr: url, fit: LADO_QR, alignment: 'center', foreground: MARCA, margin: [0, -MARCO + 18, 0, 18] },
      {
        columns: pasos.map((t, i) => ({
          width: '*',
          stack: [
            { canvas: [{ type: 'ellipse', x: (ANCHO - 96) / 8, y: 13, r1: 13, r2: 13, color: MARCA }] },
            { text: String(i + 1), alignment: 'center', color: 'white', bold: true, fontSize: 12, margin: [0, -20, 0, 0] },
            { text: t, alignment: 'center', fontSize: 11, color: '#262626', margin: [8, 12, 8, 0] },
          ],
        })),
        margin: [0, 18, 0, 0],
      },
    ],
    footer: () => ({
      stack: [
        { canvas: [{ type: 'rect', x: 0, y: 0, w: ANCHO, h: 52, color: MARCA }] },
        { text: franja, alignment: 'center', color: 'white', fontSize: 11, margin: [48, -34, 48, 0] },
      ],
      margin: [0, 28, 0, 0],
    }),
  }
}

export const pdfQrCaseta = async (url: string, vence?: string | null) => {
  const doc = await docQrCaseta(url, vence)
  const pdfMake = await cargarPdfMake()
  pdfMake.createPdf(doc).download('QR_CASETA_HOSPEDAJE.pdf')
}
