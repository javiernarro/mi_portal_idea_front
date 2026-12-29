// PDF de la cotización (formato de 2 páginas del cotizador V19), hoja de costeo interna y carta descriptiva
// (formato horizontal de Javier, 24-dic-2026). Se arman con pdfmake, igual que la DC-3.
import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces'
import { LOGO_KOMATSU } from './logoKomatsu'
import type { ICarta, ICotizacion, IPdfCliente, IRenglon } from '../services/cotizacion'
import { dinero } from '../services/cotizacion'

const AZUL_KOMATSU = '#140a9a'
const LINEA = {
  hLineWidth: () => 0.7,
  vLineWidth: () => 0.7,
  hLineColor: () => '#222',
  vLineColor: () => '#222',
}

const fecha = (iso: string | null | undefined) => {
  if (!iso) return ''
  const [a, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}

/** "Del Aula:", "Del equipo:" y "Lugar de ejecución:" en negritas, como el formato original. */
const conNegritas = (texto: string): Content => {
  const partes = texto.split(/(Del Aula:|Del equipo:|Lugar de ejecución:)/g).filter((x) => x !== '')
  return {
    text: partes.map((p) =>
      /^(Del Aula:|Del equipo:|Lugar de ejecución:)$/.test(p) ? { text: p, bold: true } : p,
    ),
  }
}

const campo = (titulo: string, valor: string | Content): Content => ({
  stack: [
    { text: titulo, bold: true, margin: [0, 0, 0, 2] },
    typeof valor === 'string' ? { text: valor || ' ' } : valor,
  ],
  margin: [0, 0, 0, 11],
})

const encabezado = (d: IPdfCliente): Content => ({
  table: {
    widths: ['33%', '34%', '33%'],
    body: [
      [
        {
          stack: [d.encabezado, d.curso, 'KOMATSU'],
          alignment: 'center',
          margin: [4, 6, 4, 6],
          fontSize: 10,
        },
        { image: LOGO_KOMATSU, width: 150, alignment: 'center', margin: [0, 8, 0, 4] },
        {
          table: {
            widths: ['*'],
            body: [
              [{ text: 'REGISTRO', alignment: 'center', margin: [0, 6, 0, 6] }],
              [{ text: d.folio, alignment: 'center', margin: [0, 6, 0, 6] }],
            ],
          },
          layout: {
            hLineWidth: (i: number) => (i === 1 ? 0.7 : 0),
            vLineWidth: () => 0,
            hLineColor: () => '#222',
          },
          fontSize: 10,
        },
      ],
    ],
  },
  layout: LINEA,
  margin: [0, 0, 0, 22],
})

export const docCotizacionCliente = (d: IPdfCliente): TDocumentDefinitions => {
  const filaGrupo = (t: string) => [
    { text: t, bold: true, colSpan: 2, fillColor: '#f5f6f8', margin: [2, 3, 2, 3] },
    {},
  ]
  const fila = (a: string, b: string) => [
    { text: a, margin: [2, 3, 2, 3] },
    { text: b || ' ', margin: [2, 3, 2, 3] },
  ]
  return {
    pageSize: 'LETTER',
    pageMargins: [40, 36, 40, 50],
    info: { title: `Cotización ${d.folio}` },
    defaultStyle: { fontSize: 10, lineHeight: 1.15 },
    watermark: d.borrador
      ? { text: 'BORRADOR', color: '#9ca3af', opacity: 0.18, bold: true }
      : undefined,
    footer: (pagina: number, total: number) => ({
      text: `Página ${pagina} de ${total}`,
      alignment: 'right',
      fontSize: 9,
      margin: [0, 10, 40, 0],
    }),
    content: [
      encabezado(d),
      {
        columns: [
          {
            width: '*',
            stack: [
              campo('Objetivo Curso:', d.objetivo),
              campo('Dirigido A:', d.dirigidoA),
              campo('Requisito del Alumno:', d.requisito),
              campo('Duración de Programa:', d.duracion),
              campo('Fecha de Ejecución:', d.ejecucion),
              campo('Cantidad Participantes:', d.participantes),
              campo('Metodología de Evaluación:', d.evaluacion),
            ],
            alignment: 'justify',
          },
          {
            width: '*',
            stack: [
              campo('Aporte del cliente:', conNegritas(d.aporteCliente)),
              campo('Costo:', d.costo),
              campo('Incluye:', d.incluye),
            ],
            alignment: 'justify',
          },
        ],
        columnGap: 28,
      },
      { text: '', pageBreak: 'after' },
      encabezado(d),
      {
        table: {
          widths: ['28%', '*'],
          body: [
            filaGrupo('DATOS DE CONTACTO'),
            fila('RAZÓN SOCIAL:', d.contacto.razonSocial),
            fila('TELÉFONO:', d.contacto.telefono),
            fila('DIRECCIÓN:', d.contacto.direccion),
            fila('CIUDAD:', d.contacto.ciudad),
            fila('ESTADO:', d.contacto.estado),
            fila('E-MAIL:', d.contacto.correo),
            filaGrupo('CONTACTO'),
            fila('NOMBRE:', d.contacto.nombre ?? ''),
            filaGrupo('DATOS DEL CLIENTE'),
            fila('NOMBRE DEL CLIENTE:', d.cliente.nombre),
            fila('CONTACTO:', d.cliente.contacto),
            fila('FECHA DE COTIZACIÓN:', fecha(d.cliente.fecha)),
            fila('PAÍS:', d.cliente.pais),
          ] as never,
        },
        layout: LINEA,
        fontSize: 9,
      },
      {
        margin: [0, 26, 0, 0],
        fontSize: 7.5,
        stack: d.condiciones.map((t, i) => ({
          columns: [
            { width: 18, text: `${i + 1}.` },
            { width: '*', text: t, alignment: 'justify' },
          ],
          margin: [0, 0, 0, 5],
        })),
      },
      {
        margin: [0, 18, 0, 0],
        alignment: 'center',
        fontSize: 9,
        stack: [
          d.pie.titulo,
          [
            d.pie.telefono && `Teléfono: ${d.pie.telefono}`,
            d.pie.correo && `E-mail: ${d.pie.correo}`,
          ]
            .filter(Boolean)
            .join('   '),
          d.pie.direccion ? `Dirección: ${d.pie.direccion}` : '',
        ].filter(Boolean),
      },
    ],
  }
}

export const docCosteoInterno = (
  c: ICotizacion & { iva: number; renglones: IRenglon[] },
): TDocumentDefinitions => {
  const tc = Number(c.tcValor ?? 0)
  const filas = c.renglones.map((r) => {
    const mxn = Number(r.cantidad) * Number(r.precioMxn)
    return [
      r.seccion,
      r.nombre,
      { text: String(Number(r.cantidad)), alignment: 'right' },
      { text: dinero(r.precioMxn), alignment: 'right' },
      { text: dinero(mxn), alignment: 'right' },
      { text: tc ? dinero(mxn / tc) : '', alignment: 'right' },
      r.fuente === 'Concur' ? `Concur ${fecha(r.fechaConcur)}` : 'Referencia',
    ]
  })
  const total = (t: string, v: string, fuerte = false) => [
    { text: t, colSpan: 5, alignment: 'right', bold: fuerte },
    {},
    {},
    {},
    {},
    { text: v, alignment: 'right', bold: fuerte },
    '',
  ]
  return {
    pageSize: 'LETTER',
    pageOrientation: 'landscape',
    pageMargins: [36, 36, 36, 40],
    info: { title: `Costeo interno ${c.folio}` },
    defaultStyle: { fontSize: 9 },
    footer: () => ({
      text: 'Documento interno. No se entrega al cliente.',
      alignment: 'center',
      fontSize: 8,
      color: '#666',
      margin: [0, 12, 0, 0],
    }),
    content: [
      {
        columns: [
          {
            stack: [
              { text: `Hoja de costeo · ${c.folio}`, fontSize: 14, bold: true },
              { text: `${c.empresa} · ${c.curso} ${c.modelos ?? ''}`, margin: [0, 2, 0, 0] },
            ],
          },
          { image: LOGO_KOMATSU, width: 110, alignment: 'right' },
        ],
        margin: [0, 0, 0, 10],
      },
      {
        table: {
          widths: ['*', '*', '*', '*'],
          body: [
            [
              { text: `Estado: ${c.estado} · Rev. ${c.revision}` },
              { text: `Cotizó: ${c.creadoPor ?? ''}` },
              { text: `Horas: ${c.horas} · Participantes: ${c.participantes}` },
              { text: `Fechas: ${fecha(c.fechaInicio)} a ${fecha(c.fechaFin)}` },
            ],
            [
              { text: `Tipo de cambio: ${tc ? tc.toFixed(4) : 'sin dato'} MXN/USD`, colSpan: 2 },
              {},
              { text: `Fuente: ${c.tcFuente ?? ''}`, colSpan: 2 },
              {},
            ],
            [
              { text: `Instructor: ${dinero(c.tarifaInstructorUsd)} USD/h` },
              { text: `Contingencia: ${Number(c.contingenciaPct ?? 0)} %` },
              { text: `Margen bruto: ${Number(c.margenPct ?? 0)} %` },
              { text: `Redondeo: ${c.redondeoUsd} USD · IVA ${c.iva} %` },
            ],
          ] as never,
        },
        layout: 'lightHorizontalLines',
        margin: [0, 0, 0, 10],
      },
      {
        table: {
          headerRows: 1,
          widths: [40, '*', 50, 70, 80, 70, 90],
          body: [
            [
              'Sección',
              'Concepto',
              { text: 'Cantidad', alignment: 'right' },
              { text: 'Precio MXN', alignment: 'right' },
              { text: 'Importe MXN', alignment: 'right' },
              { text: 'USD', alignment: 'right' },
              'Origen del precio',
            ].map((t) =>
              typeof t === 'string'
                ? { text: t, bold: true, fillColor: '#eef0f8' }
                : { ...t, bold: true, fillColor: '#eef0f8' },
            ),
            [
              'Instructor',
              `${c.instructorPrimario ?? ''}${c.instructorSecundario ? ` / ${c.instructorSecundario}` : ''}`,
              { text: String(c.horas), alignment: 'right' },
              '',
              '',
              { text: dinero(c.instructorUsd), alignment: 'right' },
              'Tarifa USD/h',
            ],
            ...filas,
            total('Gastos recuperables (viaje y Shop)', dinero(c.recuperableUsd)),
            total('Contingencia', dinero(c.contingenciaUsd)),
            total('Venta de gastos recuperables (con margen)', dinero(c.ventaRecuperableUsd)),
            total(`Precio antes de IVA (redondeado)`, dinero(c.subtotalUsd, 'USD'), true),
            total(`IVA ${c.iva} %`, dinero(c.ivaUsd, 'USD')),
            total('Total', dinero(c.totalUsd, 'USD'), true),
            ...(c.moneda === 'MXN'
              ? [
                  total(
                    'Precio cotizado en pesos (antes de IVA)',
                    dinero(c.subtotalMoneda, 'MXN'),
                    true,
                  ),
                ]
              : []),
          ] as never,
        },
        layout: 'lightHorizontalLines',
      },
    ],
  }
}

/** Viñetas de un texto con una línea por renglón (quita "- " o "• " del inicio). */
const vinetas = (texto: string | null | undefined) =>
  (texto ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

const seccionCarta = (titulo: string, cuerpo: Content[], ultimo = false) => [
  {
    stack: [{ text: titulo, bold: true, margin: [0, 0, 0, 3] }, ...cuerpo],
    margin: [4, 4, 4, 4],
    border: [true, false, true, !ultimo ? true : false],
  },
]

const listaCarta = (lineas: string[]): Content => {
  // Las líneas que empiezan con "- " son sub-viñetas (círculo) del renglón anterior, como en la carta original
  const ul: (string | { ul: string[]; type: 'circle' })[] = []
  for (const l of lineas) {
    const sub = /^[-•]\s*/.test(l)
    const texto = l.replace(/^[-•]\s*/, '')
    const ultimo = ul[ul.length - 1]
    if (sub && ul.length) {
      if (typeof ultimo === 'object') ultimo.ul.push(texto)
      else ul.push({ ul: [texto], type: 'circle' })
    } else ul.push(texto)
  }
  return { ul } as Content
}

export const docCartaDescriptiva = (c: ICarta): TDocumentDefinitions => {
  const horas = c.horasBase
  const dias = Math.max(1, Math.ceil(horas / 8))
  const duracion = [
    `${dias} ${dias === 1 ? 'sesión' : 'sesiones'} de 8 horas c/u (${horas} horas en total)`,
    ...vinetas(c.horario),
  ]
  const lugar = [`Máximo ${c.maxParticipantes} participantes por grupo`, ...vinetas(c.lugar)]
  return {
    pageSize: 'LETTER',
    pageOrientation: 'landscape',
    pageMargins: [50, 30, 50, 40],
    info: { title: `Carta descriptiva ${c.nombre}` },
    defaultStyle: { fontSize: 9, lineHeight: 1.1 },
    footer: () => ({
      text: 'CENTRO DE ENTRENAMIENTO',
      alignment: 'center',
      bold: true,
      fontSize: 9,
      margin: [0, 10, 0, 0],
    }),
    content: [
      {
        columns: [
          { width: 110, text: '' },
          {
            width: '*',
            text: 'CARTA DESCRIPTIVA',
            fontSize: 17,
            alignment: 'center',
            margin: [0, 6, 0, 0],
          },
          { width: 110, image: LOGO_KOMATSU, fit: [110, 30], alignment: 'right' },
        ],
        margin: [0, 0, 0, 16],
      },
      {
        table: {
          widths: ['48%', '52%'],
          body: [
            [
              {
                text: [c.titulo, c.modelosTexto ? `\n(${c.modelosTexto})` : ''],
                colSpan: 2,
                bold: true,
                alignment: 'center',
                margin: [4, 3, 4, 3],
              },
              {},
            ],
            [
              {
                table: {
                  widths: ['*'],
                  body: [
                    ...seccionCarta('OBJETIVO:', [{ text: c.objetivo, alignment: 'justify' }]),
                    ...seccionCarta('DURACIÓN:', [listaCarta(duracion)]),
                    ...seccionCarta('REQUERIMIENTOS DE LOS PARTICIPANTES:', [
                      listaCarta(vinetas(c.requerimientos)),
                    ]),
                    ...seccionCarta('DEL LUGAR DE INSTRUCCIÓN:', [listaCarta(lugar)], true),
                  ].map((celda) => [celda]) as never,
                },
                layout: {
                  hLineWidth: (i: number, n: { table: { body: unknown[] } }) =>
                    i === 0 || i === n.table.body.length ? 0 : 0.7,
                  vLineWidth: () => 0,
                  hLineColor: () => '#222',
                },
                margin: [-5, -3, -5, -3],
              },
              {
                stack: [
                  { text: 'TEMARIO:', bold: true, margin: [0, 8, 0, 12], characterSpacing: 0.5 },
                  ...c.temario.flatMap((s) => [
                    { text: s.titulo, color: '#1f3864', fontSize: 10, margin: [0, 0, 0, 4] },
                    { ul: s.temas, fontSize: 10, margin: [8, 0, 0, 10], lineHeight: 1.35 },
                  ]),
                ],
                margin: [4, 0, 4, 4],
              },
            ],
          ] as never,
        },
        layout: LINEA,
      },
    ],
  }
}

/** Nombre de archivo sin caracteres raros. */
export const nombreArchivo = (t: string) =>
  t
    .replace(/[^\w\s.-]+/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 80)

export { AZUL_KOMATSU }
