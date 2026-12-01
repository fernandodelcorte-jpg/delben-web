/**
 * Excel de la COTIZACIÓN AL CLIENTE (precio cliente). Regla de oro #2:
 * el tipo de entrada NO tiene ningún campo de costo Delben, y los conversores
 * `aEntradaCotizacionExcel*` copian campo a campo solo lo permitido, de modo que
 * el objeto que llega aquí no transporta costo ni siquiera en runtime.
 * Los números salen tal cual de los tipos normalizados del PDF; no se recalcula nada.
 */

import type ExcelJS from 'exceljs'
import type { ItemPDF, HerrajePDF, EspecialPDF, InfoPDF } from '@/lib/pdf-helpers'
import { calcularTotalesCotizacionDoc } from '../pdf-helpers'
import { aInfoDocumentoExcel, construirHojaDocumento } from './comun'
import type { ColumnaExcel, FilaExcel, InfoDocumentoExcel, LineaTotal } from './comun'

// ─── Tipos de entrada (sin costo Delben) ─────────────────────────────────────

export type HerrajeCotizacionExcel = Pick<HerrajePDF, 'nombre' | 'cantidad' | 'precioSubtotal' | 'ivaSubtotal'>

export type ItemCotizacionExcel = Pick<
  ItemPDF,
  'nombre' | 'codigoExcel' | 'configLinea' | 'cantidad' | 'precioSinIva' | 'precioSubtotal' | 'ivaSubtotal' | 'observaciones'
> & { herrajes: HerrajeCotizacionExcel[] }

export type EspecialCotizacionExcel = Pick<
  EspecialPDF,
  'nombre' | 'configLinea' | 'cantidad' | 'precioSubtotal' | 'ivaSubtotal' | 'observaciones' | 'herrajes'
>

export type InfoCotizacionExcel = InfoDocumentoExcel & Pick<InfoPDF, 'transporteFijo' | 'instalacionFija'>

export type EntradaCotizacionExcel = {
  info: InfoCotizacionExcel
  items: ItemCotizacionExcel[]
  herrajesSueltos: HerrajeCotizacionExcel[]
  especiales: EspecialCotizacionExcel[]
}

// ─── Conversores (lista blanca explícita, sin spread) ────────────────────────

function aHerrajeCotizacion(h: HerrajePDF): HerrajeCotizacionExcel {
  return { nombre: h.nombre, cantidad: h.cantidad, precioSubtotal: h.precioSubtotal, ivaSubtotal: h.ivaSubtotal }
}

export function aEntradaCotizacionExcel(datos: {
  info: InfoPDF
  items: ItemPDF[]
  herrajesSueltos: HerrajePDF[]
  especiales: EspecialPDF[]
}): EntradaCotizacionExcel {
  return {
    info: {
      ...aInfoDocumentoExcel(datos.info),
      transporteFijo: datos.info.transporteFijo,
      instalacionFija: datos.info.instalacionFija,
    },
    items: datos.items.map((i) => ({
      nombre: i.nombre,
      codigoExcel: i.codigoExcel,
      configLinea: i.configLinea,
      cantidad: i.cantidad,
      precioSinIva: i.precioSinIva,
      precioSubtotal: i.precioSubtotal,
      ivaSubtotal: i.ivaSubtotal,
      observaciones: i.observaciones,
      herrajes: i.herrajes.map(aHerrajeCotizacion),
    })),
    herrajesSueltos: datos.herrajesSueltos.map(aHerrajeCotizacion),
    especiales: datos.especiales.map((e) => ({
      nombre: e.nombre,
      configLinea: e.configLinea,
      cantidad: e.cantidad,
      precioSubtotal: e.precioSubtotal,
      ivaSubtotal: e.ivaSubtotal,
      observaciones: e.observaciones,
      herrajes: e.herrajes.map((h) => ({ nombre: h.nombre, cantidad: h.cantidad })),
    })),
  }
}

// ─── Columnas y filas ─────────────────────────────────────────────────────────

type ClaveCotizacion =
  | 'tipo' | 'padre' | 'codigo' | 'descripcion' | 'configuracion' | 'observaciones'
  | 'cantidad' | 'unitario' | 'subtotal' | 'iva' | 'total'

const COLUMNAS: ColumnaExcel<ClaveCotizacion>[] = [
  { clave: 'tipo', titulo: 'Tipo', ancho: 20, tipo: 'texto' },
  { clave: 'padre', titulo: 'Módulo padre', ancho: 28, tipo: 'texto' },
  { clave: 'codigo', titulo: 'Código', ancho: 14, tipo: 'texto' },
  { clave: 'descripcion', titulo: 'Descripción', ancho: 34, tipo: 'texto' },
  { clave: 'configuracion', titulo: 'Configuración (estructura · fachada · acabado)', ancho: 44, tipo: 'texto' },
  { clave: 'observaciones', titulo: 'Observaciones', ancho: 28, tipo: 'texto' },
  { clave: 'cantidad', titulo: 'Cantidad', ancho: 10, tipo: 'cantidad' },
  { clave: 'unitario', titulo: 'Unitario sin IVA', ancho: 16, tipo: 'moneda' },
  { clave: 'subtotal', titulo: 'Subtotal sin IVA', ancho: 16, tipo: 'moneda' },
  { clave: 'iva', titulo: 'IVA', ancho: 14, tipo: 'moneda' },
  { clave: 'total', titulo: 'Total', ancho: 16, tipo: 'moneda' },
]

type Fila = FilaExcel<ClaveCotizacion>

const FILA_VACIA: Fila = {
  tipo: null, padre: null, codigo: null, descripcion: null, configuracion: null, observaciones: null,
  cantidad: null, unitario: null, subtotal: null, iva: null, total: null,
}

// Importes de un renglón: Total = subtotal_linea del snapshot; IVA = ivaSubtotal;
// Subtotal sin IVA = Total − IVA (la misma resta que hace el bloque de totales del PDF).
function importes(r: { precioSubtotal: number; ivaSubtotal: number }): Pick<Fila, 'subtotal' | 'iva' | 'total'> {
  return { subtotal: r.precioSubtotal - r.ivaSubtotal, iva: r.ivaSubtotal, total: r.precioSubtotal }
}

const textoOVacio = (s: string | undefined): string | null => (s ? s : null)

function filasCotizacion(e: EntradaCotizacionExcel): Fila[] {
  const filas: Fila[] = []
  for (const it of e.items) {
    filas.push({
      ...FILA_VACIA,
      tipo: 'Módulo',
      codigo: textoOVacio(it.codigoExcel),
      descripcion: it.nombre,
      configuracion: textoOVacio(it.configLinea),
      observaciones: textoOVacio(it.observaciones),
      cantidad: it.cantidad,
      // precio_sin_iva del motor (por unidad). El motor redondea por separado
      // precio_sin_iva, iva_monto y subtotal_linea: cantidad × unitario puede diferir
      // en una unidad monetaria por pieza de Subtotal sin IVA (= Total − IVA).
      unitario: it.precioSinIva,
      ...importes(it),
    })
    for (const h of it.herrajes) {
      filas.push({ ...FILA_VACIA, tipo: 'Herraje asociado', padre: it.nombre, descripcion: h.nombre, cantidad: h.cantidad, ...importes(h) })
    }
  }
  for (const h of e.herrajesSueltos) {
    filas.push({ ...FILA_VACIA, tipo: 'Herraje suelto', descripcion: h.nombre, cantidad: h.cantidad, ...importes(h) })
  }
  for (const esp of e.especiales) {
    filas.push({
      ...FILA_VACIA,
      tipo: 'Mueble especial',
      descripcion: esp.nombre,
      configuracion: textoOVacio(esp.configLinea),
      observaciones: textoOVacio(esp.observaciones),
      cantidad: esp.cantidad,
      ...importes(esp),
    })
    // Sus herrajes no tienen precio propio en el snapshot (van dentro del especial).
    for (const h of esp.herrajes) {
      filas.push({ ...FILA_VACIA, tipo: 'Herraje de especial', padre: esp.nombre, descripcion: h.nombre, cantidad: h.cantidad })
    }
  }
  const fijos: [string, number | undefined][] = [
    ['Transporte fijo', e.info.transporteFijo],
    ['Instalación fija', e.info.instalacionFija],
  ]
  for (const [tipo, valor] of fijos) {
    // Igual que el total del PDF: un fijo en 0 no suma; no se agrega fila vacía.
    if (valor) filas.push({ ...FILA_VACIA, tipo, descripcion: tipo, subtotal: valor, iva: 0, total: valor })
  }
  return filas
}

// Mismas cifras que el PDF, pero SIEMPRE las tres líneas (también con IVA 0): en una
// hoja de datos es más útil una estructura fija que ocultar la línea.
function totalesCotizacion(e: EntradaCotizacionExcel): LineaTotal[] {
  const t = calcularTotalesCotizacionDoc(e.items, e.herrajesSueltos, e.especiales, e.info)
  return [
    { etiqueta: 'Subtotal sin IVA', valor: t.subtotalSinIva },
    { etiqueta: `IVA ${t.ivaPct}%`, valor: t.ivaTotal },
    { etiqueta: 'Total', valor: t.total, destacada: true },
  ]
}

export function construirCotizacionExcel(entrada: EntradaCotizacionExcel): ExcelJS.Workbook {
  return construirHojaDocumento({
    nombreHoja: 'Cotización',
    etiquetaNumero: 'N.º cotización',
    info: entrada.info,
    columnas: COLUMNAS,
    filas: filasCotizacion(entrada),
    totales: totalesCotizacion(entrada),
  })
}
