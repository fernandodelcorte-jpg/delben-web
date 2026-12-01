/** Descarga un workbook de exceljs como .xlsx en el navegador. */

import type ExcelJS from 'exceljs'

const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export async function descargarWorkbook(wb: ExcelJS.Workbook, nombreArchivo: string): Promise<void> {
  const buffer = await wb.xlsx.writeBuffer()
  const url = URL.createObjectURL(new Blob([buffer], { type: MIME_XLSX }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombreArchivo
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  // Revocar en el siguiente tick: algunos navegadores cancelan la descarga si se revoca en el mismo.
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
