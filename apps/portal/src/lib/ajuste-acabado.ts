/**
 * Resuelve QUÉ ajuste de acabado recibe el motor (su paso 2, `linea_acabado`).
 *
 * El motor sigue viendo un único ajuste plano — NO se toca `packages/core`. Lo que
 * cambia es quién decide ese número:
 *
 *  · DESARMADO: si existe un doc ACTIVO en /ajustes_par para el par
 *    (categoria_id, subcategoria_id), ese ajuste REEMPLAZA al plano de la
 *    subcategoría. Es el modelo "solo excepciones": sin doc, no hay excepción.
 *  · TRADICIONAL: siempre el ajuste plano de la subcategoría. Los pares no aplican.
 *
 * Ejemplo real (Magenta, descuento 12% plano): en desarmado un mueble de baño con
 * par 25% descuenta 25% y NO 12%; una cocina sin par sigue con el 12% de siempre.
 * La combinación con el descuento base de categoría la hace el motor en cascada:
 * precio × (1 − desc_base) × (1 − ajuste).
 *
 * Módulo puro (sin Firebase) para poder testearlo.
 */

import type { AjustePar } from '@/lib/firebase/tipos-firestore'

export type TipoAjuste = 'descuento' | 'ninguno' | 'recargo'

// Lo mínimo que se necesita de una subcategoría. Acepta el doc completo.
export type AjustePlano = {
  id: string
  tipo_ajuste: TipoAjuste
  ajuste_pct: number
}

// `origen` no va al motor: es trazabilidad (queda en el snapshot del ítem y
// explica en la UI de dónde salió el porcentaje).
export type AjusteResuelto = AjustePlano & { origen: 'par' | 'subcategoria' }

const SIN_AJUSTE: AjustePlano = { id: '', tipo_ajuste: 'ninguno', ajuste_pct: 0 }

export function resolverLineaAcabado(
  subcategoria: AjustePlano | null | undefined,
  categoriaId: string,
  modalidad: 'desarmado' | 'tradicional',
  ajustesPar: AjustePar[],
): AjusteResuelto {
  const plano = subcategoria ?? SIN_AJUSTE
  const base: AjusteResuelto = {
    id: plano.id,
    tipo_ajuste: plano.tipo_ajuste,
    ajuste_pct: plano.ajuste_pct,
    origen: 'subcategoria',
  }

  if (modalidad !== 'desarmado') return base
  if (!categoriaId || !plano.id) return base

  const par = ajustesPar.find(
    (p) => p.activo && p.categoria_id === categoriaId && p.subcategoria_id === plano.id,
  )
  if (!par) return base

  // El id sigue siendo el de la subcategoría: es lo que el motor registra como
  // línea de acabado y lo que la cotización guarda.
  return {
    id: plano.id,
    tipo_ajuste: par.tipo_ajuste,
    ajuste_pct: par.ajuste_pct,
    origen: 'par',
  }
}

/** Lo que el motor recibe: sin `origen`. */
export function aLineaAcabado(aj: AjusteResuelto): AjustePlano {
  return { id: aj.id, tipo_ajuste: aj.tipo_ajuste, ajuste_pct: aj.ajuste_pct }
}

/** El porcentaje con su signo: "−25%", "+7%". Vacío si no hay ajuste. */
export function porcentajeAjuste(aj: AjustePlano): string {
  if (aj.tipo_ajuste === 'ninguno' || aj.ajuste_pct === 0) return ''
  return `${aj.tipo_ajuste === 'recargo' ? '+' : '−'}${aj.ajuste_pct}%`
}

/** Sufijo para el selector de subcategoría: " (−25%)". Vacío si no hay ajuste. */
export function etiquetaAjuste(aj: AjustePlano): string {
  const pct = porcentajeAjuste(aj)
  return pct ? ` (${pct})` : ''
}
