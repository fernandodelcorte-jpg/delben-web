/**
 * Excel de la ORDEN DE COMPRA a Delben (costo Delben, SIN IVA siempre).
 * Solo para roles que ven costo (nunca distribuidor_comercial: lo garantiza el
 * botón que lo invoca). Su entrada solo lleva campos de costo: no escribe precio
 * de venta ni IVA. No incluye transporte/instalación fijos (son del distribuidor).
 */

import type ExcelJS from 'exceljs'
import type { ItemPDF, HerrajePDF, EspecialPDF, InfoPDF } from '@/lib/pdf-helpers'
import { calcularTotalOrdenCompraDoc } from '../pdf-helpers'
import { aInfoDocumentoExcel, construirHojaDocumento } from './comun'
import type { ColumnaExcel, FilaExcel, InfoDocumentoExcel, LineaTotal } from './comun'

export type HerrajeOrdenCompraExcel = Pick<HerrajePDF, 'nombre' | 'cantidad' | 'costoSubtotal'>

export type ItemOrdenCompraExcel = Pick<
  ItemPDF,
  'nombre' | 'codigoExcel' | 'configLinea' | 'cantidad' | 'costoUnitario' | 'costoSubtotal' | 'observaciones'
> & { herrajes: HerrajeOrdenCompraExcel[] }

export type EspecialOrdenCompraExcel = Pick<
  EspecialPDF,
  'nombre' | 'configLinea' | 'cantidad' | 'costoSubtotal' | 'observaciones' | 'herrajes'
>

export type EntradaOrdenCompraExcel = {
  info: InfoDocumentoExcel
  items: ItemOrdenCompraExcel[]
  herrajesSueltos: HerrajeOrdenCompraExcel[]
  especiales: EspecialOrdenCompraExcel[]
}

function aHerrajeOrdenCompra(h: HerrajePDF): HerrajeOrdenCompraExcel {
  return { nombre: h.nombre, cantidad: h.cantidad, costoSubtotal: h.costoSubtotal }
}

export function aEntradaOrdenCompraExcel(datos: {
  info: InfoPDF
  items: ItemPDF[]
  herrajesSueltos: HerrajePDF[]
  especiales: EspecialPDF[]
}): EntradaOrdenCompraExcel {
  return {
    info: aInfoDocumentoExcel(datos.info),
    items: datos.items.map((i) => ({
      nombre: i.nombre,
      codigoExcel: i.codigoExcel,
      configLinea: i.configLinea,
      cantidad: i.cantidad,
      costoUnitario: i.costoUnitario,
      costoSubtotal: i.costoSubtotal,
      observaciones: i.observaciones,
      herrajes: i.herrajes.map(aHerrajeOrdenCompra),
    })),
    herrajesSueltos: datos.herrajesSueltos.map(aHerrajeOrdenCompra),
    especiales: datos.especiales.map((e) => ({
      nombre: e.nombre,
      configLinea: e.configLinea,
      cantidad: e.cantidad,
      costoSubtotal: e.costoSubtotal,
      observaciones: e.observaciones,
      herrajes: e.herrajes.map((h) => ({ nombre: h.nombre, cantidad: h.cantidad })),
    })),
  }
}

type ClaveOrden =
  | 'tipo' | 'padre' | 'codigo' | 'descripcion' | 'configuracion' | 'observaciones'
  | 'cantidad' | 'costoUnitario' | 'costoSubtotal'

// Mismas columnas de importe que el PDF: "Costo u." (solo módulos) y "Subtotal".
const COLUMNAS: ColumnaExcel<ClaveOrden>[] = [
  { clave: 'tipo', titulo: 'Tipo', ancho: 20, tipo: 'texto' },
  { clave: 'padre', titulo: 'Módulo padre', ancho: 28, tipo: 'texto' },
  { clave: 'codigo', titulo: 'Código', ancho: 14, tipo: 'texto' },
  { clave: 'descripcion', titulo: 'Descripción', ancho: 34, tipo: 'texto' },
  { clave: 'configuracion', titulo: 'Configuración (estructura · fachada · acabado)', ancho: 44, tipo: 'texto' },
  { clave: 'observaciones', titulo: 'Observaciones', ancho: 28, tipo: 'texto' },
  { clave: 'cantidad', titulo: 'Cantidad', ancho: 10, tipo: 'cantidad' },
  { clave: 'costoUnitario', titulo: 'Costo unitario', ancho: 16, tipo: 'moneda' },
  { clave: 'costoSubtotal', titulo: 'Costo subtotal', ancho: 16, tipo: 'moneda' },
]

type Fila = FilaExcel<ClaveOrden>

const FILA_VACIA: Fila = {
  tipo: null, padre: null, codigo: null, descripcion: null, configuracion: null, observaciones: null,
  cantidad: null, costoUnitario: null, costoSubtotal: null,
}

const textoOVacio = (s: string | undefined): string | null => (s ? s : null)

function filasOrdenCompra(e: EntradaOrdenCompraExcel): Fila[] {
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
      costoUnitario: it.costoUnitario,
      costoSubtotal: it.costoSubtotal,
    })
    for (const h of it.herrajes) {
      filas.push({ ...FILA_VACIA, tipo: 'Herraje asociado', padre: it.nombre, descripcion: h.nombre, cantidad: h.cantidad, costoSubtotal: h.costoSubtotal })
    }
  }
  for (const h of e.herrajesSueltos) {
    filas.push({ ...FILA_VACIA, tipo: 'Herraje suelto', descripcion: h.nombre, cantidad: h.cantidad, costoSubtotal: h.costoSubtotal })
  }
  for (const esp of e.especiales) {
    filas.push({
      ...FILA_VACIA,
      tipo: 'Mueble especial',
      descripcion: esp.nombre,
      configuracion: textoOVacio(esp.configLinea),
      observaciones: textoOVacio(esp.observaciones),
      cantidad: esp.cantidad,
      costoSubtotal: esp.costoSubtotal,
    })
    for (const h of esp.herrajes) {
      filas.push({ ...FILA_VACIA, tipo: 'Herraje de especial', padre: esp.nombre, descripcion: h.nombre, cantidad: h.cantidad })
    }
  }
  return filas
}

// Bloque idéntico al PDF: Subtotal / Total orden de compra, SIN IVA siempre.
function totalesOrdenCompra(e: EntradaOrdenCompraExcel): LineaTotal[] {
  const total = calcularTotalOrdenCompraDoc(e.items, e.herrajesSueltos, e.especiales)
  return [
    { etiqueta: 'Subtotal', valor: total },
    { etiqueta: 'Total orden de compra', valor: total, destacada: true },
  ]
}

export function construirOrdenCompraExcel(entrada: EntradaOrdenCompraExcel): ExcelJS.Workbook {
  return construirHojaDocumento({
    nombreHoja: 'Orden de compra',
    etiquetaNumero: 'N.º cotización',
    info: entrada.info,
    columnas: COLUMNAS,
    filas: filasOrdenCompra(entrada),
    totales: totalesOrdenCompra(entrada),
  })
}
