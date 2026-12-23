import type { Content, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces'
import { cargarPdfMake } from '@/helper/cargarPdfMake'
import moment from 'moment'
import { mismoNombre, type IFichaReCat, type IRequisitoReCat } from '../interfaces/recat'

// Azul Komatsu (medido en la imagen de Javier): RGB 14, 19, 113 · CMYK aprox. C88 M83 Y0 K56
const AZUL = '#0e1371'
const ROJO = '#c0392b'
const VERDE = '#1e8449'
const NARANJA = '#d68910'
// Tonos más fuertes solo para los números de los indicadores
const VERDE_FUERTE = '#0b6b2e'
const ROJO_FUERTE = '#b0170c'
const NARANJA_FUERTE = '#c45a00'
// Carta: 612 x 792 pt. Margen de media pulgada (36 pt) para que ninguna impresora corte
const MARGEN = 36
const ANCHO_UTIL = 612 - MARGEN * 2
const GRIS = '#6b7280'
const FONDO = '#eef0f6'

const fecha = (f: string | null | undefined) => (f ? moment(f).format('DD/MM/YYYY') : '')

const barra = (porcentaje: number, ancho: number, alto = 8, color = AZUL): Content => {
  const lleno = Math.max(0, Math.min(1, porcentaje / 100)) * ancho
  return {
    canvas: [
      { type: 'rect', x: 0, y: 0, w: ancho, h: alto, color: '#d9dcea' },
      ...(lleno > 0 ? [{ type: 'rect' as const, x: 0, y: 0, w: lleno, h: alto, color }] : []),
    ],
  }
}

const titulo = (texto: string, color = AZUL): Content => ({
  table: {
    widths: ['*'],
    body: [
      [
        {
          text: texto,
          bold: true,
          color: 'white',
          fontSize: 9,
          fillColor: color,
          margin: [4, 2, 4, 2],
        },
      ],
    ],
  },
  layout: 'noBorders',
  margin: [0, 10, 0, 3],
})

const tablaSimple = (
  encabezados: string[],
  filas: TableCell[][],
  widths: (string | number)[],
  vacio: string,
): Content => {
  if (!filas.length) {
    return { text: vacio, fontSize: 8, color: GRIS, italics: true, margin: [4, 2, 0, 0] }
  }
  return {
    table: {
      headerRows: 1,
      widths,
      body: [encabezados.map((h) => ({ text: h, fontSize: 7, color: GRIS, bold: true })), ...filas],
    },
    layout: {
      hLineWidth: (i: number) => (i === 0 ? 0 : 0.5),
      vLineWidth: () => 0,
      hLineColor: () => '#d9dcea',
      paddingTop: () => 2,
      paddingBottom: () => 2,
    },
    fontSize: 8,
  }
}

const textoEvidencia = (r: IRequisitoReCat) => {
  if (!r.acreditado) return r.evidencia
  return mismoNombre(r.acreditado.curso, r.requisito)
    ? r.evidencia
    : `${r.evidencia}: ${r.acreditado.curso}`
}

const categoriaDeBloque = (f: IFichaReCat, numero: number) => {
  const c = f.bloques.find((b) => b.numero === numero)?.categoria
  return c === 'ESPECIALISTA' ? 'Esp.' : (c ?? '')
}

// Cierre de la ficha con recomendaciones (texto aprobado por Javier, 12-nov-2026)
const siguientesPasos = (cumple: boolean): Content[] => {
  const parrafo = (text: Content, margin: [number, number, number, number] = [0, 0, 0, 6]) =>
    ({ text, fontSize: 9, lineHeight: 1.2, margin }) as Content
  if (cumple) {
    return [
      { ...(titulo('SIGUIENTES PASOS') as object), unbreakable: true } as Content,
      parrafo([
        { text: '¡Felicidades! ', bold: true },
        'Cumples con los requisitos de capacitación para tu próxima categoría y podrás ser considerado para la evaluación de recategorización. Mantén tus cursos al día en Rankmi y en el portal, y consulta a tu supervisor sobre los siguientes pasos de tu evaluación.',
      ]),
    ]
  }
  const punto = (titulo: string, texto: string): Content => ({
    text: [{ text: titulo + ' ', bold: true }, texto],
    fontSize: 9,
    lineHeight: 1.2,
    margin: [0, 0, 0, 4],
  })
  return [
    {
      unbreakable: true,
      stack: [
        titulo('SIGUIENTES PASOS'),
        parrafo(
          'Tu plan de carrera avanza con cada curso que acreditas. Completa tus requisitos faltantes, presenciales y de e-learning, para estar listo cuando llegue tu siguiente oportunidad. Te recomendamos:',
        ),
        {
          ol: [
            punto(
              'Revisa con frecuencia tus cursos asignados en Rankmi',
              'para mantener al día tus e-learning. Si no acreditas alguno, pide apoyo a tu Coordinador de Personas y Sustentabilidad.',
            ),
            punto(
              'Consulta en el portal el calendario de capacitaciones',
              'y pide a tu supervisor que te inscriba en los cursos pendientes, faltantes o por volver a tomar.',
            ),
            punto(
              'Revisa tu ficha de manera periódica',
              'para conocer tu avance y saber qué te falta en cada bloque. Un curso cuenta cuando lo acreditas con 80 o más.',
            ),
            punto(
              'Acredita a la primera.',
              'Prepárate, participa activamente y aprovecha cada curso; un curso no acreditado debe tomarse de nuevo y retrasa tu avance.',
            ),
          ],
          margin: [8, 0, 0, 4],
        },
        parrafo(
          [
            'Al completar tus requisitos podrás ser considerado para la evaluación de recategorización. ',
            {
              text: '¡Tu desarrollo depende de ti, y en el Centro de Entrenamiento te acompañamos!',
              bold: true,
              color: AZUL,
            },
          ],
          [0, 2, 0, 0],
        ),
      ],
    },
  ]
}

const contenidoFicha = (f: IFichaReCat, primera: boolean): Content[] => {
  const e = f.empleado
  const ind = f.indicadores
  // Etiqueta pequeña arriba y valor abajo
  const dato = (
    etiqueta: string,
    valor: string,
    extra: { colSpan?: number } = {},
    destacado = false,
  ): TableCell => ({
    stack: [
      { text: etiqueta.toUpperCase(), fontSize: 6.5, color: GRIS },
      {
        text: valor,
        bold: true,
        fontSize: destacado ? 13 : 9,
        color: destacado ? AZUL : undefined,
        margin: [0, 1, 0, 0] as [number, number, number, number],
      },
    ],
    margin: [0, 3, 0, 3] as [number, number, number, number],
    ...extra,
  })
  // Categoría: valor grande en azul, centrado bajo su etiqueta
  const categoria = (etiqueta: string, valor: string): TableCell => ({
    table: {
      widths: ['auto'],
      body: [
        [{ text: etiqueta.toUpperCase(), fontSize: 6.5, color: GRIS }],
        [
          {
            text: valor,
            bold: true,
            fontSize: 13,
            color: AZUL,
            alignment: 'center',
            margin: [0, 1, 0, 0] as [number, number, number, number],
          },
        ],
      ],
    },
    layout: 'noBorders',
    margin: [0, 3, 0, 3] as [number, number, number, number],
  })

  return [
    {
      table: {
        widths: ['*'],
        body: [
          [
            {
              text: [
                { text: 'FICHA DE RECATEGORIZACIÓN', bold: true },
                { text: '  |  Plan de Carrera Servicio Técnico' },
              ],
              color: 'white',
              fontSize: 12,
              alignment: 'center',
              fillColor: AZUL,
              margin: [6, 6, 6, 6],
            },
          ],
        ],
      },
      layout: 'noBorders',
      pageBreak: primera ? undefined : 'before',
    },
    {
      text: `Centro de Entrenamiento · Komatsu Maquinarias México · Generada el ${moment().format('DD/MM/YYYY HH:mm')}`,
      fontSize: 9,
      color: '#374151',
      margin: [0, 4, 0, 10],
    },
    {
      columns: [
        {
          width: '*',
          table: {
            widths: [95, '*', 110],
            body: [
              [dato('No. de empleado', e.numero), dato('Nombre', e.nombre, { colSpan: 2 }), {}],
              [dato('Puesto', e.cargo, { colSpan: 2 }), {}, dato('Sucursal', e.sucursal)],
              [
                categoria('Categoría actual', e.categoriaTexto),
                categoria('Próxima categoría', e.siguiente ?? 'Categoría máxima'),
                dato('Jefe inmediato', e.jefeInmediato || 'Sin asignar'),
              ],
            ],
          },
          layout: {
            hLineWidth: (i: number, node: { table: { body: unknown[] } }) =>
              i === 0 || i === node.table.body.length ? 0 : 0.5,
            vLineWidth: () => 0,
            hLineColor: () => '#d9dcea',
            paddingLeft: () => 0,
          },
        },
        {
          width: 150,
          stack: [
            {
              text: '¿CUMPLE PARA SU PRÓXIMA CATEGORÍA?',
              fontSize: 6.5,
              color: GRIS,
              alignment: 'center',
              margin: [0, 0, 0, 3],
            },
            {
              table: {
                widths: ['*'],
                body: [
                  [
                    {
                      text: f.cumple ? 'CUMPLE' : 'NO CUMPLE',
                      color: 'white',
                      bold: true,
                      fontSize: 13,
                      alignment: 'center',
                      fillColor: f.cumple ? VERDE : ROJO,
                      margin: [0, 25, 0, 25],
                    },
                  ],
                ],
              },
              layout: 'noBorders',
            },
          ],
        },
      ],
      columnGap: 16,
    },
    {
      margin: [0, 12, 0, 0],
      table: {
        widths: ['*', '*', '*', '*', '*'],
        body: [
          ['REQUISITOS QUE APLICAN', 'CUMPLIDOS', 'FALTAN', 'VOLVER A TOMAR', 'AVANCE'].map(
            (t) => ({
              text: t,
              fontSize: 6.5,
              color: t === 'REQUISITOS QUE APLICAN' || t === 'AVANCE' ? AZUL : GRIS,
              bold: t === 'REQUISITOS QUE APLICAN' || t === 'AVANCE',
              alignment: 'center',
              fillColor: FONDO,
              margin: [0, 4, 0, 0],
            }),
          ),
          [
            { text: `${ind.requisitos}`, color: AZUL },
            { text: `${ind.cumplidos}`, color: VERDE_FUERTE },
            { text: `${ind.faltan}`, color: ROJO_FUERTE },
            { text: `${ind.volverATomar}`, color: NARANJA_FUERTE },
            { text: `${ind.avance}%`, color: AZUL },
          ].map((c) => ({
            ...c,
            fontSize: 13,
            bold: true,
            alignment: 'center',
            fillColor: FONDO,
            margin: [0, 0, 0, 3],
          })),
        ],
      },
      layout: 'noBorders',
    },
    { ...(barra(ind.avance, ANCHO_UTIL, 5) as object), margin: [0, 2, 0, 0] } as Content,

    // Javier 10-dic-2026: avance CEK y E-learning por separado
    titulo('AVANCE POR MODALIDAD'),
    tablaSimple(
      ['Modalidad', 'Requisitos que aplican', 'Cumplidos', 'Avance', ''],
      (f.porModalidad ?? []).map((m) => [
        { text: m.nombre, bold: true },
        { text: `${m.requisitos}`, alignment: 'center' },
        { text: `${m.cumplidos}`, alignment: 'center' },
        { text: `${m.avance}%`, alignment: 'center', bold: true, color: AZUL },
        barra(m.avance, 110, 7),
      ]),
      ['*', 90, 60, 50, 112],
      '',
    ),

    titulo('AVANCE POR BLOQUE'),
    tablaSimple(
      ['#', 'Bloque', 'Se cumple en cat.', 'Avance', 'Estado', ''],
      f.bloques.map((b) => [
        `${b.numero}`,
        { text: b.nombre, bold: true },
        {
          text: b.categoria === 'ESPECIALISTA' ? 'Especialista' : b.categoria,
          alignment: 'center',
        },
        { text: b.aplica ? `${b.cumplidos} / ${b.requisitos}` : '—', alignment: 'center' },
        {
          text: b.estado,
          alignment: 'center',
          bold: b.estado !== 'No aplica',
          color: b.estado === 'Cumple' ? VERDE : b.estado === 'Falta' ? ROJO : GRIS,
        },
        b.aplica ? barra(b.requisitos ? (b.cumplidos / b.requisitos) * 100 : 0, 110, 7) : '',
      ]),
      [12, '*', 70, 50, 50, 112],
      '',
    ),

    titulo('REQUISITOS FALTANTES (incluye los de categorías anteriores)', ROJO),
    tablaSimple(
      ['#', 'Requisito faltante', 'Bloque', 'Cat.'],
      f.faltantes.map((r, i) => [
        `${i + 1}`,
        {
          text: r.requisito,
          bold: true,
        },
        r.bloqueNombre,
        { text: categoriaDeBloque(f, r.bloque), alignment: 'center' },
      ]),
      [12, '*', 120, 28],
      'Sin requisitos faltantes.',
    ),

    titulo('CAPACITACIONES NO ACREDITADAS — DEBE TOMARLAS DE NUEVO', NARANJA),
    tablaSimple(
      ['#', 'Requisito', 'Curso tomado', 'Fecha', 'Calif.', 'Cat.'],
      f.noAcreditadas.map((r, i) => [
        `${i + 1}`,
        r.requisito,
        r.noAcreditado?.curso ?? '',
        fecha(r.noAcreditado?.fecha),
        { text: `${r.noAcreditado?.calificacion ?? ''}`, alignment: 'center' },
        { text: categoriaDeBloque(f, r.bloque), alignment: 'center' },
      ]),
      [12, '*', 150, 48, 28, 28],
      'Ninguna.',
    ),

    titulo('REQUISITOS CUMPLIDOS', VERDE),
    tablaSimple(
      ['#', 'Requisito', 'Bloque', 'Cat.', 'Fecha', 'Evidencia (curso / modelo)'],
      f.cumplidos.map((r, i) => [
        `${i + 1}`,
        r.requisito,
        r.bloqueNombre,
        { text: categoriaDeBloque(f, r.bloque), alignment: 'center' },
        fecha(r.acreditado?.fecha),
        textoEvidencia(r),
      ]),
      [12, '*', 90, 22, 46, 120],
      'Aún no tiene requisitos cumplidos.',
    ),

    titulo('OPCIONALES (no cuentan para el avance)', GRIS),
    tablaSimple(
      ['#', 'Curso', 'Bloque', '¿Lo tiene?', 'Fecha'],
      f.opcionales.map((r, i) => [
        `${i + 1}`,
        r.requisito,
        r.bloqueNombre,
        {
          text: r.estado === 'Cumplido' ? 'Sí' : 'No',
          bold: true,
          color: r.estado === 'Cumplido' ? VERDE : GRIS,
          alignment: 'center',
        },
        fecha(r.acreditado?.fecha),
      ]),
      [12, '*', 110, 50, 50],
      '',
    ),
    ...siguientesPasos(f.cumple),
  ]
}

const usePdfReCat = () => {
  /** alAvanzar: avisa a la ventana de pasos cuántas fichas lleva preparadas y cuándo empieza a generar el PDF. */
  const descargarFichas = async (
    fichas: IFichaReCat[],
    alAvanzar?: (etapa: 'ficha' | 'pdf', hechas: number, total: number) => void,
  ) => {
    if (!fichas.length) return
    const total = fichas.length
    const contenido: Content[] = []
    for (let i = 0; i < total; i++) {
      contenido.push(...(contenidoFicha(fichas[i]!, i === 0) as Content[]))
      if (alAvanzar && (i % 10 === 9 || i === total - 1)) {
        alAvanzar('ficha', i + 1, total)
        // deja que la ventana de pasos se actualice en pantalla
        await new Promise((r) => setTimeout(r, 0))
      }
    }
    const doc: TDocumentDefinitions = {
      pageSize: 'LETTER',
      pageMargins: [MARGEN, MARGEN, MARGEN, MARGEN + 6],
      info: { title: 'Fichas de Re Categorización' },
      defaultStyle: { fontSize: 9 },
      footer: (pagina: number, total: number) => ({
        text: `Página ${pagina} de ${total}`,
        alignment: 'right',
        fontSize: 7,
        color: GRIS,
        margin: [0, 14, MARGEN, 0],
      }),
      content: contenido,
    }
    const nombre =
      fichas.length === 1
        ? `Ficha ReCat ${fichas[0]!.empleado.numero} ${fichas[0]!.empleado.nombre}`
        : `Fichas ReCat ${fichas.length} tecnicos ${moment().format('YYYY-MM-DD')}`
    const pdfMake = await cargarPdfMake()
    alAvanzar?.('pdf', total, total)
    await new Promise((r) => setTimeout(r, 30))
    // Espera a que el PDF termine de generarse para que la ventana de pasos se cierre al final real
    await new Promise<void>((listo) => pdfMake.createPdf(doc).download(`${nombre}.pdf`, () => listo()))
  }

  return { descargarFichas }
}

export default usePdfReCat
