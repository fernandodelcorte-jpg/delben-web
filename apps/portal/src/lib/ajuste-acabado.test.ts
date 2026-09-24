import { describe, it, expect } from 'vitest'
import { resolverLineaAcabado, etiquetaAjuste, porcentajeAjuste } from './ajuste-acabado'
import type { AjustePar } from '@/lib/firebase/tipos-firestore'

// Magenta: 12% plano en /subcategorias. En desarmado el diseño pide 12% en
// cocinas/closets/ropas/entretenimiento y 25% en baños y complementos — eso es lo
// que modelan los pares de /ajustes_par.
const MAGENTA = { id: 'magenta', tipo_ajuste: 'descuento' as const, ajuste_pct: 12 }
const SIN_AJUSTE = { id: 'melamina-estandar', tipo_ajuste: 'ninguno' as const, ajuste_pct: 0 }

function par(
  categoria: string,
  subcategoria: string,
  pct: number,
  activo = true,
  tipo: 'descuento' | 'recargo' = 'descuento',
): AjustePar {
  return {
    id: `${categoria}__${subcategoria}`,
    categoria_id: categoria,
    subcategoria_id: subcategoria,
    tipo_ajuste: tipo,
    ajuste_pct: pct,
    activo,
    created_at: 0,
    updated_at: 0,
  }
}

const PARES = [
  par('muebles-de-bano', 'magenta', 25),
  par('cocina', 'magenta', 12),
]

describe('resolverLineaAcabado', () => {
  it('desarmado con par: el par reemplaza al ajuste plano', () => {
    const r = resolverLineaAcabado(MAGENTA, 'muebles-de-bano', 'desarmado', PARES)
    expect(r).toEqual({ id: 'magenta', tipo_ajuste: 'descuento', ajuste_pct: 25, origen: 'par' })
  })

  it('desarmado sin par: cae al ajuste plano de la subcategoría', () => {
    const r = resolverLineaAcabado(MAGENTA, 'zona-ropas', 'desarmado', PARES)
    expect(r).toEqual({
      id: 'magenta',
      tipo_ajuste: 'descuento',
      ajuste_pct: 12,
      origen: 'subcategoria',
    })
  })

  it('tradicional con par: lo ignora y usa el plano', () => {
    const r = resolverLineaAcabado(MAGENTA, 'muebles-de-bano', 'tradicional', PARES)
    expect(r.ajuste_pct).toBe(12)
    expect(r.origen).toBe('subcategoria')
  })

  it('par inactivo: se ignora', () => {
    const pares = [par('muebles-de-bano', 'magenta', 25, false)]
    const r = resolverLineaAcabado(MAGENTA, 'muebles-de-bano', 'desarmado', pares)
    expect(r.ajuste_pct).toBe(12)
    expect(r.origen).toBe('subcategoria')
  })

  it("subcategoría 'ninguno' con par: manda el par", () => {
    const pares = [par('muebles-de-bano', 'melamina-estandar', 25)]
    const r = resolverLineaAcabado(SIN_AJUSTE, 'muebles-de-bano', 'desarmado', pares)
    expect(r).toEqual({
      id: 'melamina-estandar',
      tipo_ajuste: 'descuento',
      ajuste_pct: 25,
      origen: 'par',
    })
  })

  it('el par puede ser un recargo', () => {
    const pares = [par('qualita', 'magenta', 8, true, 'recargo')]
    const r = resolverLineaAcabado(MAGENTA, 'qualita', 'desarmado', pares)
    expect(r).toEqual({ id: 'magenta', tipo_ajuste: 'recargo', ajuste_pct: 8, origen: 'par' })
  })

  it('sin subcategoría o sin categoría: no hay ajuste que resolver', () => {
    expect(resolverLineaAcabado(null, 'cocina', 'desarmado', PARES)).toEqual({
      id: '',
      tipo_ajuste: 'ninguno',
      ajuste_pct: 0,
      origen: 'subcategoria',
    })
    // Especial sin categoría de referencia: no puede casar ningún par.
    expect(resolverLineaAcabado(MAGENTA, '', 'desarmado', PARES).ajuste_pct).toBe(12)
  })

  it('no mezcla pares de otra subcategoría ni de otra categoría', () => {
    const pares = [par('muebles-de-bano', 'duratex', 25), par('closets', 'magenta', 12)]
    const r = resolverLineaAcabado(MAGENTA, 'muebles-de-bano', 'desarmado', pares)
    expect(r.ajuste_pct).toBe(12)
    expect(r.origen).toBe('subcategoria')
  })

  it('sin pares cargados se comporta como antes de la rebanada B', () => {
    expect(resolverLineaAcabado(MAGENTA, 'muebles-de-bano', 'desarmado', []).ajuste_pct).toBe(12)
  })
})

describe('etiquetaAjuste', () => {
  it('muestra el signo según el tipo', () => {
    expect(etiquetaAjuste({ id: 'x', tipo_ajuste: 'descuento', ajuste_pct: 25 })).toBe(' (−25%)')
    expect(etiquetaAjuste({ id: 'x', tipo_ajuste: 'recargo', ajuste_pct: 7 })).toBe(' (+7%)')
  })

  it('no dice nada cuando no hay ajuste', () => {
    expect(etiquetaAjuste({ id: 'x', tipo_ajuste: 'ninguno', ajuste_pct: 0 })).toBe('')
    expect(etiquetaAjuste({ id: 'x', tipo_ajuste: 'descuento', ajuste_pct: 0 })).toBe('')
  })
})

describe('porcentajeAjuste', () => {
  it('da el porcentaje con signo, sin paréntesis (línea del precio en vivo)', () => {
    expect(porcentajeAjuste({ id: 'x', tipo_ajuste: 'descuento', ajuste_pct: 25 })).toBe('−25%')
    expect(porcentajeAjuste({ id: 'x', tipo_ajuste: 'recargo', ajuste_pct: 7 })).toBe('+7%')
    expect(porcentajeAjuste({ id: 'x', tipo_ajuste: 'ninguno', ajuste_pct: 0 })).toBe('')
  })
})
