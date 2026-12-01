/**
 * Piezas compartidas por los Excel de cotización y orden de compra.
 * Funciones puras sobre un Workbook de exceljs (sin DOM): testeables en Node.
 * Este módulo importa exceljs de forma estática; los botones lo cargan con
 * import() dinámico, así exceljs nunca entra al bundle inicial.
 */

import ExcelJS from 'exceljs'
import type { InfoPDF } from '@/lib/pdf-helpers'

export type Moneda = InfoPDF['moneda']

// Datos de cabecera comunes a los dos documentos (sin logos ni nada de presentación).
export type InfoDocumentoExcel = Pick<
  InfoPDF,
  'numeroConsecutivo' | 'distribuidorNombre' | 'clienteNombre' | 'proyectoNombre' | 'modalidad' | 'moneda' | 'fecha'
>

export function aInfoDocumentoExcel(info: InfoPDF): InfoDocumentoExcel {
  return {
    numeroConsecutivo: info.numeroConsecutivo,
    distribuidorNombre: info.distribuidorNombre,
    clienteNombre: info.clienteNombre,
    proyectoNombre: info.proyectoNombre,
    modalidad: info.modalidad,
    moneda: info.moneda,
    fecha: info.fecha,
  }
}

export type TipoColumna = 'texto' | 'cantidad' | 'moneda'

export type ColumnaExcel<K extends string> = {
  clave: K
  titulo: string
  ancho: number
  tipo: TipoColumna
}

export type CeldaExcel = string | number | null
export type FilaExcel<K extends string> = Record<K, CeldaExcel>

export type LineaTotal = { etiqueta: string; valor: number; destacada?: boolean }

// La tabla arranca en la fila 8: filas 1-6 de datos, fila 7 en blanco.
export const FILA_ENCABEZADO = 8

const COLOR_ETIQUETA = 'FF78716C'
const COLOR_ENCABEZADO = 'FFF5F5F4'

export function formatoMoneda(moneda: Moneda): string {
  return moneda === 'USD' ? '"US$"#,##0.00' : '"$"#,##0'
}

// Excel guarda fechas sin zona: se fija la fecha CALENDARIO local en UTC para que
// una cotización de las 23:00 en Colombia no aparezca con el día siguiente.
function fechaCalendario(fecha: Date): Date {
  return new Date(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()))
}

function escribirDatosDocumento(ws: ExcelJS.Worksheet, info: InfoDocumentoExcel, etiquetaNumero: string): void {
  const filas: [string, string | Date][] = [
    [etiquetaNumero, info.numeroConsecutivo ?? 'Sin número'],
    ['Distribuidor', info.distribuidorNombre ?? ''],
    ['Cliente', info.clienteNombre],
    ['Proyecto', info.proyectoNombre],
    ['Modalidad', info.modalidad === 'desarmado' ? 'Desarmado' : 'Tradicional'],
    ['Moneda', info.moneda],
  ]
  filas.forEach(([etiqueta, valor], i) => {
    const fila = ws.getRow(i + 1)
    fila.getCell(1).value = etiqueta
    fila.getCell(1).font = { bold: true, color: { argb: COLOR_ETIQUETA } }
    fila.getCell(2).value = valor
  })
  // Fecha a la derecha del N.º (fila 1), como fecha real de Excel.
  const fila1 = ws.getRow(1)
  fila1.getCell(4).value = 'Fecha'
  fila1.getCell(4).font = { bold: true, color: { argb: COLOR_ETIQUETA } }
  fila1.getCell(5).value = fechaCalendario(info.fecha)
  fila1.getCell(5).numFmt = 'dd/mm/yyyy'
}

function aplicarFormatoCelda(celda: ExcelJS.Cell, tipo: TipoColumna, fmtMoneda: string): void {
  if (tipo === 'moneda') celda.numFmt = fmtMoneda
  if (tipo === 'cantidad') celda.numFmt = '#,##0.##'
}

/**
 * Crea un workbook de UNA hoja: datos del documento (filas 1-6), tabla con
 * encabezado congelado y autofiltro (una fila por renglón) y bloque de totales.
 * Los números se escriben como number; nunca como texto.
 */
export function construirHojaDocumento<K extends string>(opts: {
  nombreHoja: string
  etiquetaNumero: string
  info: InfoDocumentoExcel
  columnas: ColumnaExcel<K>[]
  filas: FilaExcel<K>[]
  totales: LineaTotal[]
}): ExcelJS.Workbook {
  const { columnas, filas, totales, info } = opts
  const fmtMoneda = formatoMoneda(info.moneda)
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet(opts.nombreHoja, {
    views: [{ state: 'frozen', ySplit: FILA_ENCABEZADO }],
  })
  ws.columns = columnas.map((c) => ({ width: c.ancho }))

  escribirDatosDocumento(ws, info, opts.etiquetaNumero)

  const encabezado = ws.getRow(FILA_ENCABEZADO)
  columnas.forEach((c, i) => {
    const celda = encabezado.getCell(i + 1)
    celda.value = c.titulo
    celda.font = { bold: true }
    celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_ENCABEZADO } }
  })

  filas.forEach((f, idx) => {
    const fila = ws.getRow(FILA_ENCABEZADO + 1 + idx)
    columnas.forEach((c, i) => {
      const celda = fila.getCell(i + 1)
      celda.value = f[c.clave]
      aplicarFormatoCelda(celda, c.tipo, fmtMoneda)
    })
  })

  const ultimaFilaTabla = FILA_ENCABEZADO + Math.max(filas.length, 1)
  ws.autoFilter = {
    from: { row: FILA_ENCABEZADO, column: 1 },
    to: { row: ultimaFilaTabla, column: columnas.length },
  }

  // Totales: una fila en blanco y luego etiqueta en la penúltima columna,
  // valor en la última (bajo la columna de importe final de la tabla).
  const colValor = columnas.length
  totales.forEach((t, i) => {
    const fila = ws.getRow(ultimaFilaTabla + 2 + i)
    fila.getCell(colValor - 1).value = t.etiqueta
    fila.getCell(colValor).value = t.valor
    fila.getCell(colValor).numFmt = fmtMoneda
    if (t.destacada) {
      fila.getCell(colValor - 1).font = { bold: true }
      fila.getCell(colValor).font = { bold: true }
    }
  })

  return wb
}

// ─── Nombre de archivo ────────────────────────────────────────────────────────

const LARGO_MAX_SEGMENTO = 60

function sanearSegmento(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, LARGO_MAX_SEGMENTO)
}

/** {numero|id}_{proyecto}_{Cotizacion|OrdenCompra|Valoracion}.xlsx, saneado. */
export function nombreArchivoExcel(
  identificador: string,
  proyecto: string,
  documento: 'Cotizacion' | 'OrdenCompra' | 'Valoracion',
): string {
  const partes = [sanearSegmento(identificador) || 'borrador', sanearSegmento(proyecto) || 'proyecto', documento]
  return `${partes.join('_')}.xlsx`
}
