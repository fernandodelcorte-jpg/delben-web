import { describe, it, expect, vi } from 'vitest'
import ExcelJS from 'exceljs'

// El store importa los módulos de Firestore (inicializan Firebase al cargar): se
// sustituyen por stubs; este test solo usa la función pura calcularTotalesCotizacion.
vi.mock('@/lib/firestore/cotizaciones', () => ({}))
vi.mock('@/lib/firestore/valoraciones', () => ({}))

import { calcularTotalesCotizacion } from '@/store/carrito'
import type { ItemCarrito, ItemHerrajeCarrito, ItemEspecial } from '@/store/carrito'
import {
  itemCarritoToPDF,
  herrajeCarritoToPDF,
  especialCarritoToPDF,
  calcularTotalOrdenCompraDoc,
  type InfoPDF,
} from '@/lib/pdf-helpers'
import { aEntradaCotizacionExcel, construirCotizacionExcel } from './cotizacion-excel'
import { aEntradaOrdenCompraExcel, construirOrdenCompraExcel } from './orden-compra-excel'
import { FILA_ENCABEZADO, nombreArchivoExcel } from './comun'

// ─── Fixture ──────────────────────────────────────────────────────────────────
// Costos con valores "marcadores" (terminan en 777) para detectar cualquier fuga
// a la cotización cliente.

const resultado = (unitSinIva: number, iva: number, cantidad: number, costo: number) => ({
  precio_sin_iva: unitSinIva,
  iva_monto: iva,
  precio_final_unitario: unitSinIva + iva,
  subtotal_linea: (unitSinIva + iva) * cantidad,
  costo_delben: costo,
})

const config = {
  tipoEstructuraNombre: 'Aglomerado',
  tipoFachadaNombre: 'Lisa',
  subcategoriaNombre: 'Estándar',
  acabadoNombre: 'Roble',
  acabadoEstructura: null,
  colorVidrio: null,
  colorMetal: null,
}

const items = [
  {
    id: 'i1',
    modulo: { nombre: 'Alacena 60', codigo_excel: 'ALA-60' },
    config: { ...config, cantidad: 2, observaciones: 'Lado izquierdo' },
    resultado: resultado(1_000_000, 190_000, 2, 600_777),
    herrajesAsociados: [
      { accesorio: { nombre: 'Bisagra cierre lento' }, cantidad: 4, resultado: resultado(20_000, 3_800, 4, 9_777) },
    ],
  },
  {
    id: 'i2',
    modulo: { nombre: 'Base 80', codigo_excel: 'BAS-80' },
    config: { ...config, cantidad: 1.5, observaciones: '' },
    resultado: resultado(500_000, 95_000, 1.5, 300_777),
    herrajesAsociados: [],
  },
] as unknown as ItemCarrito[]

const herrajes = [
  { accesorio: { nombre: 'Tirador 128mm' }, cantidad: 3, resultado: resultado(15_000, 2_850, 3, 7_777) },
] as unknown as ItemHerrajeCarrito[]

const especiales = [
  {
    id: 'e1',
    nombre: 'Mueble a medida',
    tipoEstructuraNombre: 'MDF',
    tipoFachadaNombre: 'Lisa',
    acabadoNombre: 'Blanco',
    acabadoEstructura: null,
    colorVidrio: null,
    ancho: 900,
    alto: 2100,
    profundidad: 600,
    cantidad: 1,
    precioClienteUnitario: 2_380_000,
    precioDelbenUnitario: 1_200_777,
    resultado: { iva_monto: 380_000 },
    observaciones: '',
    herrajes: [{ nombre: 'Riel', cantidad: 2 }],
  },
] as unknown as ItemEspecial[]

const TRANSPORTE = 150_000
const INSTALACION = 250_000

function info(moneda: 'COP' | 'USD'): InfoPDF {
  return {
    clienteNombre: 'Ana Pérez',
    numeroConsecutivo: 'PIE-BOG-2026-0007',
    proyectoNombre: 'Cocina Chicó',
    modalidad: 'tradicional',
    fecha: new Date(2026, 11, 1, 23, 30),
    moneda,
    distribuidorNombre: 'Piedra & Madera',
    transporteFijo: TRANSPORTE,
    instalacionFija: INSTALACION,
    logoDistribuidorUrl: 'https://ejemplo/logo.png',
  }
}

const datosPDF = (moneda: 'COP' | 'USD') => ({
  info: info(moneda),
  items: items.map(itemCarritoToPDF),
  herrajesSueltos: herrajes.map(herrajeCarritoToPDF),
  especiales: especiales.map(especialCarritoToPDF),
})

// Ida y vuelta por el binario .xlsx: lo que se verifica es lo que abre Excel.
async function releer(wb: ExcelJS.Workbook): Promise<ExcelJS.Worksheet> {
  const buffer = await wb.xlsx.writeBuffer()
  const copia = new ExcelJS.Workbook()
  await copia.xlsx.load(buffer as ArrayBuffer)
  const ws = copia.worksheets[0]
  if (!ws) throw new Error('El workbook no tiene hojas')
  return ws
}

function encabezados(ws: ExcelJS.Worksheet): string[] {
  const vals = ws.getRow(FILA_ENCABEZADO).values as unknown[]
  return vals.slice(1).map(String)
}

// Lee el bloque de totales: etiqueta (penúltima col) → valor (última col).
function leerTotales(ws: ExcelJS.Worksheet): Map<string, number> {
  const nCols = encabezados(ws).length
  const totales = new Map<string, number>()
  ws.eachRow((fila, n) => {
    if (n <= FILA_ENCABEZADO) return
    const etiqueta = fila.getCell(nCols - 1).value
    const valor = fila.getCell(nCols).value
    if (typeof etiqueta === 'string' && fila.getCell(1).value === null && typeof valor === 'number') {
      totales.set(etiqueta, valor)
    }
  })
  return totales
}

function filasTabla(ws: ExcelJS.Worksheet): ExcelJS.Row[] {
  const filas: ExcelJS.Row[] = []
  ws.eachRow((fila, n) => {
    if (n > FILA_ENCABEZADO && fila.getCell(1).value !== null) filas.push(fila)
  })
  return filas
}

function columna(ws: ExcelJS.Worksheet, titulo: string): number {
  const idx = encabezados(ws).indexOf(titulo)
  if (idx < 0) throw new Error(`Columna "${titulo}" no encontrada`)
  return idx + 1
}

// ─── Cotización cliente ───────────────────────────────────────────────────────

describe('construirCotizacionExcel', () => {
  it('el Total coincide con calcularTotalesCotizacion (carrito = PDF = Excel)', async () => {
    // Arrange
    const esperado = calcularTotalesCotizacion(items, herrajes, especiales, TRANSPORTE, INSTALACION)

    // Act
    const ws = await releer(construirCotizacionExcel(aEntradaCotizacionExcel(datosPDF('COP'))))
    const totales = leerTotales(ws)

    // Assert
    expect(totales.get('Total')).toBeCloseTo(esperado.total, 6)
    const ivaEsperado = 190_000 * 2 + 3_800 * 4 + 95_000 * 1.5 + 2_850 * 3 + 380_000
    expect(totales.get('IVA 19%')).toBeCloseTo(ivaEsperado, 6)
    expect(totales.get('Subtotal sin IVA')).toBeCloseTo(esperado.total - ivaEsperado, 6)
  })

  it('la columna Total de la tabla suma lo mismo que el Total del bloque', async () => {
    const ws = await releer(construirCotizacionExcel(aEntradaCotizacionExcel(datosPDF('COP'))))
    const col = columna(ws, 'Total')
    const suma = filasTabla(ws).reduce((s, f) => {
      const v = f.getCell(col).value
      return s + (typeof v === 'number' ? v : 0)
    }, 0)
    expect(suma).toBeCloseTo(leerTotales(ws).get('Total') ?? NaN, 6)
  })

  it('una fila por renglón con su Tipo, y el herraje asociado apunta a su módulo padre', async () => {
    const ws = await releer(construirCotizacionExcel(aEntradaCotizacionExcel(datosPDF('COP'))))
    const tipos = filasTabla(ws).map((f) => f.getCell(1).value)
    expect(tipos).toEqual([
      'Módulo', 'Herraje asociado', 'Módulo', 'Herraje suelto',
      'Mueble especial', 'Herraje de especial', 'Transporte fijo', 'Instalación fija',
    ])
    const herraje = filasTabla(ws)[1]
    expect(herraje?.getCell(columna(ws, 'Módulo padre')).value).toBe('Alacena 60')
  })

  it('las celdas de importe y cantidad son number, con formato de moneda COP sin decimales', async () => {
    const ws = await releer(construirCotizacionExcel(aEntradaCotizacionExcel(datosPDF('COP'))))
    const modulo = filasTabla(ws)[0]
    if (!modulo) throw new Error('sin filas')
    for (const titulo of ['Cantidad', 'Unitario sin IVA', 'Subtotal sin IVA', 'IVA', 'Total']) {
      expect(typeof modulo.getCell(columna(ws, titulo)).value).toBe('number')
    }
    expect(modulo.getCell(columna(ws, 'Total')).numFmt).toBe('"$"#,##0')
    expect(filasTabla(ws)[2]?.getCell(columna(ws, 'Cantidad')).value).toBe(1.5)
  })

  it('Unitario sin IVA = precio_sin_iva del motor, y cantidad × unitario = Subtotal sin IVA', async () => {
    // Fixture sin residuo de redondeo (precio_final = sin IVA + IVA exacto).
    const ws = await releer(construirCotizacionExcel(aEntradaCotizacionExcel(datosPDF('COP'))))
    const modulo = filasTabla(ws)[0]
    if (!modulo) throw new Error('sin filas')
    const unitario = modulo.getCell(columna(ws, 'Unitario sin IVA')).value
    const cantidad = modulo.getCell(columna(ws, 'Cantidad')).value
    expect(unitario).toBe(1_000_000)
    expect(Number(cantidad) * Number(unitario)).toBe(modulo.getCell(columna(ws, 'Subtotal sin IVA')).value)
  })

  it('USD usa formato con 2 decimales', async () => {
    const ws = await releer(construirCotizacionExcel(aEntradaCotizacionExcel(datosPDF('USD'))))
    expect(filasTabla(ws)[0]?.getCell(columna(ws, 'Total')).numFmt).toBe('"US$"#,##0.00')
  })

  it('no recibe ni escribe ningún costo Delben (regla de oro #2)', async () => {
    // La entrada ya no transporta campos de costo, ni siquiera en runtime.
    const entrada = aEntradaCotizacionExcel(datosPDF('COP'))
    expect(JSON.stringify(entrada)).not.toMatch(/costo/i)

    // Ningún valor marcador de costo aparece en el archivo.
    const ws = await releer(construirCotizacionExcel(entrada))
    const costos = new Set([600_777, 9_777, 300_777, 7_777, 1_200_777, 600_777 * 2, 9_777 * 4, 300_777 * 1.5, 7_777 * 3])
    ws.eachRow((fila) => {
      fila.eachCell((c) => {
        if (typeof c.value === 'number') expect(costos.has(c.value)).toBe(false)
      })
    })
  })

  it('tiene encabezado congelado, autofiltro y datos del documento en las filas 1-6', async () => {
    const ws = await releer(construirCotizacionExcel(aEntradaCotizacionExcel(datosPDF('COP'))))
    expect(ws.views[0]).toMatchObject({ state: 'frozen', ySplit: FILA_ENCABEZADO })
    expect(ws.autoFilter).toBeTruthy()
    expect(ws.getRow(1).getCell(2).value).toBe('PIE-BOG-2026-0007')
    expect(ws.getRow(6).getCell(2).value).toBe('COP')
    // 23:30 del 1-dic en Colombia sigue siendo 1-dic en el Excel.
    const fecha = ws.getRow(1).getCell(5).value
    expect(fecha instanceof Date ? fecha.toISOString().slice(0, 10) : fecha).toBe('2026-12-01')
  })

  it('sin IVA: igual muestra Subtotal / IVA 0% / Total', async () => {
    const base = datosPDF('USD')
    const sinIva = {
      ...base,
      items: base.items.map((i) => ({ ...i, ivaSubtotal: 0, herrajes: i.herrajes.map((h) => ({ ...h, ivaSubtotal: 0 })) })),
      herrajesSueltos: base.herrajesSueltos.map((h) => ({ ...h, ivaSubtotal: 0 })),
      especiales: base.especiales.map((e) => ({ ...e, ivaSubtotal: 0 })),
    }
    const ws = await releer(construirCotizacionExcel(aEntradaCotizacionExcel(sinIva)))
    const totales = leerTotales(ws)
    expect([...totales.keys()]).toEqual(['Subtotal sin IVA', 'IVA 0%', 'Total'])
    expect(totales.get('IVA 0%')).toBe(0)
    expect(totales.get('Subtotal sin IVA')).toBe(totales.get('Total'))
  })
})

// ─── Orden de compra ─────────────────────────────────────────────────────────

describe('construirOrdenCompraExcel', () => {
  it('Subtotal = Total orden de compra = costo Delben, SIN IVA y sin fijos', async () => {
    // Arrange
    const d = datosPDF('COP')
    const esperado = 600_777 * 2 + 9_777 * 4 + 300_777 * 1.5 + 7_777 * 3 + 1_200_777

    // Act
    const ws = await releer(construirOrdenCompraExcel(aEntradaOrdenCompraExcel(d)))
    const totales = leerTotales(ws)

    // Assert
    expect(calcularTotalOrdenCompraDoc(d.items, d.herrajesSueltos, d.especiales)).toBeCloseTo(esperado, 6)
    expect([...totales.keys()]).toEqual(['Subtotal', 'Total orden de compra'])
    expect(totales.get('Subtotal')).toBeCloseTo(esperado, 6)
    expect(totales.get('Total orden de compra')).toBeCloseTo(esperado, 6)
    expect(encabezados(ws).some((h) => /IVA/.test(h))).toBe(false)
    expect(filasTabla(ws).map((f) => f.getCell(1).value)).not.toContain('Transporte fijo')
  })

  it('celdas de costo son number con formato USD de 2 decimales', async () => {
    const ws = await releer(construirOrdenCompraExcel(aEntradaOrdenCompraExcel(datosPDF('USD'))))
    const modulo = filasTabla(ws)[0]
    const celda = modulo?.getCell(columna(ws, 'Costo subtotal'))
    expect(typeof celda?.value).toBe('number')
    expect(celda?.numFmt).toBe('"US$"#,##0.00')
  })
})

describe('nombreArchivoExcel', () => {
  it('sanea acentos, espacios y caracteres especiales', () => {
    expect(nombreArchivoExcel('PIE-BOG-2026-0007', 'Cocina Chicó / Piso 3', 'Cotizacion')).toBe(
      'PIE-BOG-2026-0007_Cocina_Chico_Piso_3_Cotizacion.xlsx',
    )
    expect(nombreArchivoExcel('', '***', 'OrdenCompra')).toBe('borrador_proyecto_OrdenCompra.xlsx')
  })
})

// ─── Valoración (variante del generador de orden de compra) ──────────────────

describe('Excel de valoración (construirOrdenCompraExcel, variante "Valoración")', () => {
  const VALORACION = { titulo: 'Valoración', etiquetaNumero: 'N.º OP' }

  // Igual que hace ValoracionExcelButton: lista blanca de costo + N.º de OP en la fila 1.
  function construirValoracion(numeroOp?: string) {
    const entrada = aEntradaOrdenCompraExcel(datosPDF('COP'))
    return construirOrdenCompraExcel({ ...entrada, info: { ...entrada.info, numeroConsecutivo: numeroOp } }, VALORACION)
  }

  it('no contiene ningún campo ni valor de venta ni IVA (regla de oro #2)', async () => {
    // Arrange: el fixture trae venta e IVA DISTINTOS de 0, para probar que se descartan.
    const d = datosPDF('COP')
    const venta = new Set<number>([TRANSPORTE, INSTALACION])
    for (const i of d.items) {
      ;[i.precioSinIva, i.ivaMonto, i.ivaSubtotal, i.precioUnitario, i.precioSubtotal].forEach((v) => venta.add(v))
      i.herrajes.forEach((h) => [h.precioSubtotal, h.ivaSubtotal].forEach((v) => venta.add(v)))
    }
    d.herrajesSueltos.forEach((h) => [h.precioSubtotal, h.ivaSubtotal].forEach((v) => venta.add(v)))
    d.especiales.forEach((e) => [e.precioSubtotal, e.ivaSubtotal].forEach((v) => venta.add(v)))
    venta.delete(0)

    // Act
    const entrada = aEntradaOrdenCompraExcel(d)
    const ws = await releer(construirValoracion('OP-1234'))

    // Assert: ni en la entrada ni en el archivo
    expect(JSON.stringify(entrada)).not.toMatch(/precio|iva|transporte|instalacion/i)
    expect(encabezados(ws).some((h) => /IVA|precio|venta/i.test(h))).toBe(false)
    ws.eachRow((fila) => {
      fila.eachCell((c) => {
        if (typeof c.value === 'number') expect(venta.has(c.value)).toBe(false)
        if (typeof c.value === 'string') expect(c.value).not.toMatch(/IVA|venta/i)
      })
    })
  })

  it('trae la columna Observaciones con su valor', async () => {
    const ws = await releer(construirValoracion('OP-1234'))
    const modulo = filasTabla(ws)[0]
    expect(modulo?.getCell(columna(ws, 'Observaciones')).value).toBe('Lado izquierdo')
  })

  it('encabezado con N.º de OP, hoja "Valoración" y total de costo Delben sin IVA', async () => {
    const ws = await releer(construirValoracion('OP-1234'))
    expect(ws.name).toBe('Valoración')
    expect(ws.getRow(1).getCell(1).value).toBe('N.º OP')
    expect(ws.getRow(1).getCell(2).value).toBe('OP-1234')
    const esperado = 600_777 * 2 + 9_777 * 4 + 300_777 * 1.5 + 7_777 * 3 + 1_200_777
    const totales = leerTotales(ws)
    expect([...totales.keys()]).toEqual(['Subtotal', 'Total valoración'])
    expect(totales.get('Total valoración')).toBeCloseTo(esperado, 6)
  })

  it('sin N.º de OP la fila 1 lo indica', async () => {
    const ws = await releer(construirValoracion(undefined))
    expect(ws.getRow(1).getCell(2).value).toBe('Sin número')
  })
})
