'use client'

import { ExcelBotonBase } from './excel-boton-base'
import type { ItemPDF, HerrajePDF, EspecialPDF, InfoPDF } from '@/lib/pdf-helpers'

// Excel de la orden de compra (costo Delben, sin IVA). La página solo lo renderiza
// para roles que ven costo Delben — NUNCA distribuidor_comercial (regla de oro #2).

type Props = {
  info: InfoPDF
  items: ItemPDF[]
  herrajesSueltos: HerrajePDF[]
  especiales?: EspecialPDF[]
  /** numero_consecutivo, o el id de la cotización si aún no tiene número. */
  identificador: string
}

export function OrdenCompraExcelButton({ info, items, herrajesSueltos, especiales = [], identificador }: Props) {
  async function generar() {
    const [{ aEntradaOrdenCompraExcel, construirOrdenCompraExcel }, { nombreArchivoExcel }, { descargarWorkbook }] =
      await Promise.all([
        import('@/lib/excel/orden-compra-excel'),
        import('@/lib/excel/comun'),
        import('@/lib/excel/descargar'),
      ])
    const wb = construirOrdenCompraExcel(aEntradaOrdenCompraExcel({ info, items, herrajesSueltos, especiales }))
    await descargarWorkbook(wb, nombreArchivoExcel(identificador, info.proyectoNombre, 'OrdenCompra'))
  }

  return <ExcelBotonBase etiqueta="Orden de compra Excel" generar={generar} />
}
