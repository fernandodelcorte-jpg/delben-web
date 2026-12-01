'use client'

import { ExcelBotonBase } from './excel-boton-base'
import type { ItemPDF, HerrajePDF, EspecialPDF, InfoPDF } from '@/lib/pdf-helpers'

// Excel de la cotización al cliente. Antes de construir el workbook, los datos pasan
// por aEntradaCotizacionExcel (lista blanca sin costo Delben): la función que escribe
// el Excel nunca recibe campos de costo. La condición de rol la decide la página.

type Props = {
  info: InfoPDF
  items: ItemPDF[]
  herrajesSueltos?: HerrajePDF[]
  especiales?: EspecialPDF[]
  /** numero_consecutivo, o el id de la cotización si aún no tiene número. */
  identificador: string
}

export function CotizacionExcelButton({ info, items, herrajesSueltos = [], especiales = [], identificador }: Props) {
  async function generar() {
    const [{ aEntradaCotizacionExcel, construirCotizacionExcel }, { nombreArchivoExcel }, { descargarWorkbook }] =
      await Promise.all([
        import('@/lib/excel/cotizacion-excel'),
        import('@/lib/excel/comun'),
        import('@/lib/excel/descargar'),
      ])
    const wb = construirCotizacionExcel(aEntradaCotizacionExcel({ info, items, herrajesSueltos, especiales }))
    await descargarWorkbook(wb, nombreArchivoExcel(identificador, info.proyectoNombre, 'Cotizacion'))
  }

  return <ExcelBotonBase etiqueta="Cotización Excel" generar={generar} />
}
