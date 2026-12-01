'use client'

import { ExcelBotonBase } from './excel-boton-base'
import type { ItemPDF, HerrajePDF, EspecialPDF, InfoPDF } from '@/lib/pdf-helpers'

// Excel de la VALORACIÓN: documento interno de Delben para facturación. Usa el mismo
// generador que la orden de compra (como el PDF de valoración reusa OrdenCompraPDF),
// variante "Valoración" con N.º de OP. Regla de oro #2: los datos pasan por
// aEntradaOrdenCompraExcel (lista blanca SOLO costo): nunca precio de venta ni IVA.
// exceljs se carga con import() dinámico al hacer clic.

type Props = {
  info: InfoPDF
  items: ItemPDF[]
  herrajesSueltos: HerrajePDF[]
  especiales?: EspecialPDF[]
  numeroOp?: string
  /** id de la valoración: nombre de archivo cuando no hay N.º de OP. */
  identificador: string
}

export function ValoracionExcelButton({ info, items, herrajesSueltos, especiales = [], numeroOp, identificador }: Props) {
  async function generar() {
    const [{ aEntradaOrdenCompraExcel, construirOrdenCompraExcel }, { nombreArchivoExcel }, { descargarWorkbook }] =
      await Promise.all([
        import('@/lib/excel/orden-compra-excel'),
        import('@/lib/excel/comun'),
        import('@/lib/excel/descargar'),
      ])
    const entrada = aEntradaOrdenCompraExcel({ info, items, herrajesSueltos, especiales })
    // La valoración no tiene consecutivo de cotización: la fila 1 lleva el N.º de OP.
    const wb = construirOrdenCompraExcel(
      { ...entrada, info: { ...entrada.info, numeroConsecutivo: numeroOp } },
      { titulo: 'Valoración', etiquetaNumero: 'N.º OP' },
    )
    await descargarWorkbook(wb, nombreArchivoExcel(numeroOp ?? identificador, info.proyectoNombre, 'Valoracion'))
  }

  return <ExcelBotonBase etiqueta="Valoración Excel" generar={generar} />
}
