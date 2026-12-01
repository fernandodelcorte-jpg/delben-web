import { describe, it, expect } from 'vitest'
import { calcularTotalesCotizacionDoc, calcularTotalOrdenCompraDoc } from './pdf-helpers'
import type { ItemPDF, HerrajePDF, EspecialPDF } from './pdf-helpers'

// No-regresión del refactor de totales: las fórmulas de abajo son COPIA LITERAL de
// las que tenían cotizacion-pdf.tsx y orden-compra-pdf.tsx antes de extraerlas.
// Se exige igualdad exacta (toBe), no aproximada.

type Fijos = { transporteFijo?: number; instalacionFija?: number }

function totalesCotizacionAntes(items: ItemPDF[], herrajesSueltos: HerrajePDF[], especiales: EspecialPDF[], info: Fijos) {
  const totalModulos = items.reduce((s, i) => s + i.precioSubtotal, 0)
  const totalHerrajesAsoc = items.reduce(
    (s, i) => s + i.herrajes.reduce((hs, h) => hs + h.precioSubtotal, 0),
    0,
  )
  const totalHerrajesSueltos = herrajesSueltos.reduce((s, h) => s + h.precioSubtotal, 0)
  const totalEspeciales = especiales.reduce((s, e) => s + e.precioSubtotal, 0)
  const transporteFijo = info.transporteFijo ?? 0
  const instalacionFija = info.instalacionFija ?? 0
  const total =
    totalModulos + totalHerrajesAsoc + totalHerrajesSueltos + totalEspeciales + transporteFijo + instalacionFija
  const ivaTotal =
    items.reduce((s, i) => s + i.ivaSubtotal + i.herrajes.reduce((hs, h) => hs + h.ivaSubtotal, 0), 0) +
    herrajesSueltos.reduce((s, h) => s + h.ivaSubtotal, 0) +
    especiales.reduce((s, e) => s + e.ivaSubtotal, 0)
  const subtotalSinIva = total - ivaTotal
  const baseGravada = total - transporteFijo - instalacionFija - ivaTotal
  const ivaPct = baseGravada > 0 ? Math.round((ivaTotal / baseGravada) * 100) : 0
  return { subtotalSinIva, ivaTotal, ivaPct, total }
}

function totalOrdenCompraAntes(items: ItemPDF[], herrajesSueltos: HerrajePDF[], especiales: EspecialPDF[]) {
  const totalModulos = items.reduce((s, i) => s + i.costoSubtotal, 0)
  const totalHerrajesAsociados = items.reduce(
    (s, i) => s + i.herrajes.reduce((hs, h) => hs + h.costoSubtotal, 0),
    0,
  )
  const totalHerrajesSueltos = herrajesSueltos.reduce((s, h) => s + h.costoSubtotal, 0)
  const totalEspeciales = especiales.reduce((s, e) => s + e.costoSubtotal, 0)
  return totalModulos + totalHerrajesAsociados + totalHerrajesSueltos + totalEspeciales
}

// Generador determinista (sin Math.random): montos con decimales tipo USD.
function crearAleatorio(semilla: number) {
  let x = semilla
  return () => {
    x = (x * 1_103_515_245 + 12_345) % 2_147_483_648
    return x / 2_147_483_648
  }
}

function fixture(semilla: number) {
  const r = crearAleatorio(semilla)
  const monto = () => Math.round(r() * 5_000_000) / 100
  const cant = () => 1 + Math.floor(r() * 4)
  const herraje = (): HerrajePDF => ({
    nombre: 'h', cantidad: cant(), precioSubtotal: monto(), ivaSubtotal: monto() * 0.19, costoSubtotal: monto(),
  })
  const n = (max: number) => Math.floor(r() * max)
  const items: ItemPDF[] = Array.from({ length: n(8) }, (_, k) => ({
    id: `i${k}`, nombre: 'm', codigoExcel: '', configLinea: '', cantidad: cant(),
    precioSinIva: monto(), ivaMonto: monto(), ivaSubtotal: monto() * 0.16, precioUnitario: monto(),
    precioSubtotal: monto(), costoUnitario: monto(), costoSubtotal: monto(), observaciones: '',
    herrajes: Array.from({ length: n(4) }, herraje),
  }))
  const herrajesSueltos = Array.from({ length: n(5) }, herraje)
  const especiales: EspecialPDF[] = Array.from({ length: n(3) }, (_, k) => ({
    id: `e${k}`, nombre: 'e', configLinea: '', cantidad: cant(), precioSubtotal: monto(),
    ivaSubtotal: r() > 0.3 ? monto() * 0.19 : 0, costoSubtotal: monto(), observaciones: '', herrajes: [],
  }))
  const fijos: Fijos = { transporteFijo: r() > 0.5 ? monto() : undefined, instalacionFija: r() > 0.5 ? monto() : undefined }
  return { items, herrajesSueltos, especiales, fijos }
}

describe('totales de documentos: refactor sin cambio de resultado', () => {
  it('cotización: idéntico bit a bit a la fórmula previa del PDF (500 casos)', () => {
    for (let semilla = 1; semilla <= 500; semilla++) {
      const { items, herrajesSueltos, especiales, fijos } = fixture(semilla)
      expect(calcularTotalesCotizacionDoc(items, herrajesSueltos, especiales, fijos)).toEqual(
        totalesCotizacionAntes(items, herrajesSueltos, especiales, fijos),
      )
    }
  })

  it('orden de compra: idéntico bit a bit a la fórmula previa del PDF (500 casos)', () => {
    for (let semilla = 1; semilla <= 500; semilla++) {
      const { items, herrajesSueltos, especiales } = fixture(semilla)
      expect(calcularTotalOrdenCompraDoc(items, herrajesSueltos, especiales)).toBe(
        totalOrdenCompraAntes(items, herrajesSueltos, especiales),
      )
    }
  })
})
