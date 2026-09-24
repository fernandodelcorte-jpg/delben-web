'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Plus, Minus, Trash, CaretDown, CaretUp, FloppyDisk, CircleNotch, PencilSimple, Sparkle } from '@phosphor-icons/react'
import { useCarrito } from '@/store/carrito'
import type { ItemCarrito, ItemHerrajeCarrito, HerrajeAsociado, ItemEspecial } from '@/store/carrito'
import { useAuth } from '@/components/providers/auth-provider'
import { getCampanasActivas } from '@/lib/firestore/campanas'
import { listarAjustesPar } from '@/lib/firestore/ajustes-par'
import { getTasaUsdActual } from '@/lib/firestore/config'
import { BuscadorModulos } from '@/components/cotizador/buscador-modulos'
import { FichaModulo } from '@/components/cotizador/ficha-modulo'
import { ModuloImagen } from '@/components/cotizador/modulo-imagen'
import { formatCOP } from '@/lib/datos-demo'

export default function ValoracionBorradorPage() {
  const router = useRouter()
  const { usuario } = useAuth()
  const cotizacionInfo = useCarrito((s) => s.cotizacionInfo)
  const items = useCarrito((s) => s.items)
  const itemsHerraje = useCarrito((s) => s.itemsHerraje)
  const pantallaActiva = useCarrito((s) => s.pantallaActiva)
  const valoracionGuardadaId = useCarrito((s) => s.valoracionGuardadaId)
  const distribuidorData = useCarrito((s) => s.distribuidorData)
  const abrirBuscador = useCarrito((s) => s.abrirBuscador)
  const eliminarItem = useCarrito((s) => s.eliminarItem)
  const eliminarHerraje = useCarrito((s) => s.eliminarHerraje)
  const editarModulo = useCarrito((s) => s.editarModulo)
  const cambiarCantidadItem = useCarrito((s) => s.cambiarCantidadItem)
  const cambiarCantidadHerraje = useCarrito((s) => s.cambiarCantidadHerraje)
  const guardarValoracion = useCarrito((s) => s.guardarValoracion)
  const actualizarNumeroOp = useCarrito((s) => s.actualizarNumeroOp)
  const setCampanas = useCarrito((s) => s.setCampanas)
  const setAjustesPar = useCarrito((s) => s.setAjustesPar)
  const [errorAjustesPar, setErrorAjustesPar] = useState(false)
  const setTasaUsd = useCarrito((s) => s.setTasaUsd)
  const itemsEspeciales = useCarrito((s) => s.itemsEspeciales)
  const eliminarEspecial = useCarrito((s) => s.eliminarEspecial)
  const cambiarCantidadEspecial = useCarrito((s) => s.cambiarCantidadEspecial)

  const [expandidos, setExpandidos] = useState<Set<string>>(new Set())
  const [guardando, setGuardando] = useState(false)
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null)

  useEffect(() => {
    if (!cotizacionInfo) {
      router.replace('/admin/valoraciones/nueva')
    }
  }, [cotizacionInfo, router])

  // Ajustes por par (rebanada B). Facturación valora con el mismo `agregarItem` que
  // el comercial, así que aquí aplica el mismo bloqueo: sin pares no se calcula.
  const cargarAjustesPar = useCallback(() => {
    setErrorAjustesPar(false)
    listarAjustesPar()
      .then((pares) => setAjustesPar(pares.filter((p) => p.activo)))
      .catch((err) => {
        console.error('[valoración borrador] Error cargando ajustes por par:', err)
        setErrorAjustesPar(true)
      })
  }, [setAjustesPar])

  useEffect(() => {
    getCampanasActivas().then(setCampanas).catch(() => {})
    cargarAjustesPar()
    getTasaUsdActual().then(setTasaUsd).catch(() => {})
  }, [setCampanas, cargarAjustesPar, setTasaUsd])

  if (!cotizacionInfo) return null

  const hayItems = items.length > 0 || itemsHerraje.length > 0 || itemsEspeciales.length > 0

  const totalEspecialesDelben = itemsEspeciales.reduce((s, i) => s + i.precioDelbenUnitario * i.cantidad, 0)

  const totalCostoTrasDescuentos =
    items.reduce((s, i) => s + i.resultado.costo_tras_descuentos * i.config.cantidad, 0) +
    items.reduce(
      (s, i) => s + i.herrajesAsociados.reduce((hs, h) => hs + h.resultado.costo_tras_descuentos * h.cantidad, 0),
      0,
    ) +
    itemsHerraje.reduce((s, i) => s + i.resultado.costo_tras_descuentos * i.cantidad, 0)

  const totalCostoDelben =
    items.reduce((s, i) => s + i.resultado.costo_delben * i.config.cantidad, 0) +
    items.reduce(
      (s, i) => s + i.herrajesAsociados.reduce((hs, h) => hs + h.resultado.costo_delben * h.cantidad, 0),
      0,
    ) +
    itemsHerraje.reduce((s, i) => s + i.resultado.costo_delben * i.cantidad, 0) +
    totalEspecialesDelben

  function toggleExpandido(id: string) {
    setExpandidos((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function handleGuardar() {
    if (!usuario || !distribuidorData) {
      setErrorGuardar('Falta información del distribuidor.')
      return
    }
    setGuardando(true)
    setErrorGuardar(null)
    try {
      const id = await guardarValoracion(distribuidorData.id, distribuidorData.nombre, usuario.uid)
      router.push(`/admin/valoraciones/${id}`)
    } catch (e) {
      // Loguea el error REAL (p. ej. el de Firestore) para no quedar ciegos: el
      // mensaje al usuario es genérico a propósito, pero la causa debe verse en consola.
      console.error('Error al guardar valoración:', e)
      setErrorGuardar('Error al guardar. Intenta de nuevo.')
      setGuardando(false)
    }
  }

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header */}
      <div className="border-b border-stone-200 bg-white px-6 py-4">
        <div className="mx-auto max-w-4xl flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              href="/admin/valoraciones"
              className="text-xs text-stone-400 hover:text-stone-600 transition-colors shrink-0"
            >
              ← Valoraciones
            </Link>
            <div className="h-4 w-px bg-stone-200" />
            <div className="min-w-0">
              <p className="text-xs text-stone-400 truncate">
                {distribuidorData?.nombre ?? '—'} · {cotizacionInfo.clienteNombre}
              </p>
              <p className="text-sm font-semibold text-stone-900 truncate">
                {cotizacionInfo.proyectoNombre}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span
              className={[
                'rounded-full px-2.5 py-1 text-xs font-semibold',
                cotizacionInfo.modalidad === 'desarmado'
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-600',
              ].join(' ')}
            >
              {cotizacionInfo.modalidad === 'desarmado' ? 'Desarmado' : 'Tradicional'}
            </span>
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
              {valoracionGuardadaId ? 'Actualizar' : 'Borrador'}
            </span>
          </div>
        </div>
      </div>

      {/* Contenido */}
      <div className="mx-auto max-w-4xl px-6 py-8">
        {/* Los ajustes por par no cargaron: sin ellos el cálculo en desarmado usaría el
            ajuste plano de la subcategoría. Se bloquea agregar hasta reintentar. */}
        {errorAjustesPar && (
          <div className="mb-8 flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-red-800">
                No se pudieron cargar los ajustes por categoría
              </p>
              <p className="mt-0.5 text-xs text-red-700 leading-relaxed">
                Sin ellos el costo Delben en desarmado saldría mal (el adicional por acabado no se
                aplicaría). Agregar productos está bloqueado hasta que carguen.
              </p>
            </div>
            <button
              type="button"
              onClick={cargarAjustesPar}
              className="tactil shrink-0 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors"
            >
              Reintentar
            </button>
          </div>
        )}

        {/* Número de OP (interno Delben) — editable durante la valoración */}
        <div className="mb-8 rounded-xl border border-stone-200 bg-white px-5 py-4">
          <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2">
            N.º de OP
          </label>
          <input
            value={cotizacionInfo.numeroOp ?? ''}
            onChange={(e) => actualizarNumeroOp(e.target.value)}
            placeholder="Ej. BOG-1042"
            className="w-full max-w-xs rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm placeholder:text-stone-400 outline-none focus:border-stone-400 focus:ring-2 focus:ring-stone-100 transition-all tabular-nums"
          />
          <p className="mt-1.5 text-xs text-stone-400">Orden de Producción interna. Solo referencia; no aparece en el PDF.</p>
        </div>

        {/* Módulos */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-stone-900 tracking-tight">Módulos</h2>
          <button
            onClick={abrirBuscador}
            className="tactil flex items-center gap-1.5 rounded-lg bg-caoba-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-caoba-700 transition-all"
          >
            <Plus size={13} weight="bold" />
            Agregar producto
          </button>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-200 bg-white py-14 text-center">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-caoba-50 mb-3">
              <Plus size={18} weight="bold" className="text-caoba-500" />
            </div>
            <p className="text-sm font-semibold text-stone-700">Sin módulos aún</p>
            <p className="mt-1 text-xs text-stone-400">Usa &ldquo;Agregar producto&rdquo; para comenzar.</p>
          </div>
        ) : (
          <div className="rounded-xl border border-stone-200 bg-white overflow-hidden divide-y divide-stone-100">
            {items.map((item, i) => (
              <div key={item.id} className="animate-aparecer" style={{ animationDelay: `${Math.min(i, 4) * 40}ms` }}>
                <CarritoItemRow
                  item={item}
                  expandido={expandidos.has(item.id)}
                  onToggle={() => toggleExpandido(item.id)}
                  onEliminar={() => eliminarItem(item.id)}
                  onEditar={() => editarModulo(item)}
                  onCambiarCantidad={(delta) => cambiarCantidadItem(item.id, delta)}
                />
              </div>
            ))}
          </div>
        )}

        {/* Herrajes sueltos */}
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-stone-900 tracking-tight">Herrajes</h2>
          </div>
          {itemsHerraje.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-200 bg-white py-8 text-center">
              <p className="text-xs text-stone-400">
                Sin herrajes. Búscalos en &ldquo;Agregar producto → Herrajes&rdquo;.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-stone-200 bg-white overflow-hidden divide-y divide-stone-100">
              {itemsHerraje.map((item, i) => (
                <div key={item.id} className="animate-aparecer" style={{ animationDelay: `${Math.min(i, 4) * 40}ms` }}>
                  <HerrajeItemRow
                    item={item}
                    onEliminar={() => eliminarHerraje(item.id)}
                    onCambiarCantidad={(delta) => cambiarCantidadHerraje(item.id, delta)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Módulos especiales */}
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-stone-900 tracking-tight flex items-center gap-1.5">
              <Sparkle size={14} weight="fill" className="text-stone-400" />
              Especiales
            </h2>
          </div>
          {itemsEspeciales.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-200 bg-white py-8 text-center">
              <p className="text-xs text-stone-400">
                Sin módulos especiales. Úsalos en &ldquo;Agregar producto → Crear módulo especial&rdquo;.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-stone-200 bg-white overflow-hidden divide-y divide-stone-100">
              {itemsEspeciales.map((item, i) => (
                <div key={item.id} className="animate-aparecer" style={{ animationDelay: `${Math.min(i, 4) * 40}ms` }}>
                  <EspecialItemRowVal
                    item={item}
                    onEliminar={() => eliminarEspecial(item.id)}
                    onCambiarCantidad={(delta) => cambiarCantidadEspecial(item.id, delta)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Totales internos Delben */}
        {hayItems && (
          <div className="mt-10 space-y-4">
            <div className="rounded-xl border border-stone-200 bg-stone-50 px-5 py-4 space-y-3">
              <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">
                Resumen interno Delben
              </p>
              <div className="flex items-center justify-between">
                <p className="text-sm text-stone-500">Costo de producción</p>
                <p className="text-sm font-medium text-stone-700 tabular-nums">
                  {formatCOP(totalCostoTrasDescuentos)}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-stone-200 pt-3">
                <p className="text-sm text-stone-800 font-medium">Precio Delben al distribuidor</p>
                <p className="text-base font-bold text-stone-900 tabular-nums">
                  {formatCOP(totalCostoDelben)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-6 flex-wrap">
              <p className="text-xs text-stone-400">
                {items.length} módulo{items.length !== 1 ? 's' : ''}
                {itemsHerraje.length > 0 &&
                  ` · ${itemsHerraje.length} herraje${itemsHerraje.length !== 1 ? 's' : ''}`}{' '}
                · COP
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleGuardar}
                  disabled={guardando || !hayItems}
                  className="tactil flex items-center gap-2 rounded-lg bg-caoba-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-caoba-700 disabled:opacity-50 transition-colors"
                >
                  {guardando ? (
                    <CircleNotch size={16} className="animate-spin" />
                  ) : (
                    <FloppyDisk size={16} />
                  )}
                  {guardando ? 'Guardando…' : valoracionGuardadaId ? 'Actualizar valoración' : 'Guardar valoración'}
                </button>
                {errorGuardar && (
                  <p className="text-xs text-red-600">{errorGuardar}</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {pantallaActiva === 'buscador' && <BuscadorModulos />}
      {pantallaActiva === 'ficha' && <FichaModulo />}
    </div>
  )
}

// ─── Fila módulo ──────────────────────────────────────────────────────────────

function CarritoItemRow({
  item,
  expandido,
  onToggle,
  onEliminar,
  onEditar,
  onCambiarCantidad,
}: {
  item: ItemCarrito
  expandido: boolean
  onToggle: () => void
  onEliminar: () => void
  onEditar: () => void
  onCambiarCantidad: (delta: number) => void
}) {
  return (
    <div>
      <div className="flex items-center gap-3 px-4 py-3.5">
        <button onClick={onToggle} className="tactil flex-1 flex items-center gap-3 text-left min-w-0">
          <ModuloImagen url={item.modulo.imagen_url} nombre={item.modulo.nombre} size="sm" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-stone-800 leading-snug truncate">{item.modulo.nombre}</p>
            <p className="text-xs text-stone-400 truncate mt-0.5">
              {item.config.tipoEstructuraNombre} · {item.config.tipoFachadaNombre} · {item.config.acabadoNombre}
            </p>
            {item.config.observaciones && (
              <p className="text-xs text-stone-500 italic truncate mt-0.5">
                {item.config.observaciones}
              </p>
            )}
          </div>
          {expandido ? (
            <CaretUp size={14} className="shrink-0 text-stone-400" weight="bold" />
          ) : (
            <CaretDown size={14} className="shrink-0 text-stone-400" weight="bold" />
          )}
        </button>

        <div className="shrink-0 text-right">
          <p className="text-sm font-bold text-stone-900 tabular-nums">
            {formatCOP(item.resultado.costo_delben * item.config.cantidad)}
          </p>
          {item.config.cantidad > 1 && (
            <p className="text-xs text-stone-400 tabular-nums">
              {formatCOP(item.resultado.costo_delben)} c/u
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onCambiarCantidad(-0.5)}
            className="tactil flex h-7 w-7 items-center justify-center rounded-md border border-stone-200 text-stone-400 hover:bg-stone-50 hover:text-stone-700 transition-colors"
          >
            <Minus size={11} weight="bold" />
          </button>
          <input
            type="number"
            min="0.1"
            step="0.5"
            value={item.config.cantidad}
            onChange={(e) => {
              const n = parseFloat(e.target.value)
              if (!isNaN(n) && n > 0) onCambiarCantidad(parseFloat((n - item.config.cantidad).toFixed(4)))
            }}
            className="w-10 text-center text-xs font-semibold text-stone-700 tabular-nums bg-transparent border-none outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            onClick={() => onCambiarCantidad(0.5)}
            className="tactil flex h-7 w-7 items-center justify-center rounded-md border border-stone-200 text-stone-400 hover:bg-stone-50 hover:text-stone-700 transition-colors"
          >
            <Plus size={11} weight="bold" />
          </button>
        </div>

        <button
          onClick={onEditar}
          className="tactil shrink-0 rounded-md p-1.5 text-stone-300 hover:bg-stone-100 hover:text-stone-600 transition-colors"
          title="Editar módulo"
        >
          <PencilSimple size={15} weight="bold" />
        </button>

        <button
          onClick={onEliminar}
          className="tactil shrink-0 rounded-md p-1.5 text-stone-300 hover:bg-red-50 hover:text-red-500 transition-colors"
        >
          <Trash size={15} weight="bold" />
        </button>
      </div>

      {expandido && (
        <div className="border-t border-stone-100 px-4 py-4 bg-stone-50 space-y-4">
          <DetalleGrid item={item} />
          {item.herrajesAsociados.length > 0 && (
            <HerrajesAsociadosList herrajes={item.herrajesAsociados} />
          )}
        </div>
      )}
    </div>
  )
}

function HerrajeItemRow({
  item,
  onEliminar,
  onCambiarCantidad,
}: {
  item: ItemHerrajeCarrito
  onEliminar: () => void
  onCambiarCantidad: (delta: number) => void
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-stone-100 text-xs font-semibold text-stone-500">
          {String(item.accesorio.codigo).slice(0, 3)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-stone-800 leading-snug truncate">{item.accesorio.nombre}</p>
          <p className="text-xs text-stone-400 mt-0.5">cód. {item.accesorio.codigo}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-bold text-stone-900 tabular-nums">
            {formatCOP(item.resultado.costo_delben * item.cantidad)}
          </p>
          {item.cantidad > 1 && (
            <p className="text-xs text-stone-400 tabular-nums">
              {formatCOP(item.resultado.costo_delben)} c/u
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onCambiarCantidad(-0.5)}
            className="tactil flex h-7 w-7 items-center justify-center rounded-md border border-stone-200 text-stone-400 hover:bg-stone-50 hover:text-stone-700 transition-colors"
          >
            <Minus size={11} weight="bold" />
          </button>
          <input
            type="number"
            min="0.1"
            step="0.5"
            value={item.cantidad}
            onChange={(e) => {
              const n = parseFloat(e.target.value)
              if (!isNaN(n) && n > 0) onCambiarCantidad(parseFloat((n - item.cantidad).toFixed(4)))
            }}
            className="w-10 text-center text-xs font-semibold text-stone-700 tabular-nums bg-transparent border-none outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            onClick={() => onCambiarCantidad(0.5)}
            className="tactil flex h-7 w-7 items-center justify-center rounded-md border border-stone-200 text-stone-400 hover:bg-stone-50 hover:text-stone-700 transition-colors"
          >
            <Plus size={11} weight="bold" />
          </button>
        </div>

        <button
          onClick={onEliminar}
          className="tactil shrink-0 rounded-md p-1.5 text-stone-300 hover:bg-red-50 hover:text-red-500 transition-colors"
        >
          <Trash size={15} weight="bold" />
        </button>
    </div>
  )
}

function HerrajesAsociadosList({ herrajes }: { herrajes: HerrajeAsociado[] }) {
  return (
    <div>
      <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2">
        Herrajes del módulo
      </p>
      <div className="space-y-1">
        {herrajes.map((h) => (
          <div key={h.accesorio.id} className="flex items-center justify-between text-xs">
            <span className="text-stone-600 truncate pr-3">
              {h.accesorio.nombre}
              <span className="text-stone-400 ml-1.5">×{h.cantidad}</span>
            </span>
            <span className="font-medium text-stone-700 tabular-nums shrink-0">
              {formatCOP(h.resultado.costo_delben * h.cantidad)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function DetalleGrid({ item }: { item: ItemCarrito }) {
  const filas: [string, string][] = [
    ['Estructura', item.config.tipoEstructuraNombre],
    ['Fachada', item.config.tipoFachadaNombre],
    ['Subcategoría', item.config.subcategoriaNombre],
    ['Acabado fachada', item.config.acabadoNombre],
    ['Alto × Prof.', `${item.config.altura} × ${item.config.profundidad} mm`],
  ]
  if (item.config.acabadoEstructura) filas.push(['Color estructura', item.config.acabadoEstructura])
  if (item.config.colorVidrio) filas.push(['Vidrio', item.config.colorVidrio])
  if (item.config.colorMetal) filas.push(['Metal', item.config.colorMetal])
  if (item.config.observaciones) filas.push(['Observaciones', item.config.observaciones])

  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
      {filas.map(([label, valor]) => (
        <div key={label} className="flex gap-2">
          <span className="text-stone-400 shrink-0">{label}:</span>
          <span className="text-stone-700 font-medium">{valor}</span>
        </div>
      ))}
      <div className="col-span-2 mt-2 pt-2 border-t border-stone-200">
        <div className="flex gap-6 flex-wrap">
          <div>
            <span className="text-stone-400">Costo producción:</span>{' '}
            <span className="font-medium text-stone-700">{formatCOP(item.resultado.costo_tras_descuentos)}</span>
          </div>
          <div>
            <span className="text-stone-400">Precio Delben:</span>{' '}
            <span className="font-semibold text-stone-900">{formatCOP(item.resultado.costo_delben)}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function EspecialItemRowVal({
  item,
  onEliminar,
  onCambiarCantidad,
}: {
  item: ItemEspecial
  onEliminar: () => void
  onCambiarCantidad: (delta: number) => void
}) {
  const dims = [
    item.ancho ? `${item.ancho}` : null,
    `${item.alto}`,
    `${item.profundidad}`,
  ].filter(Boolean).join(' × ')

  return (
    <div>
      <div className="flex items-center gap-3 px-4 py-3.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-stone-100">
          <Sparkle size={14} weight="fill" className="text-stone-500" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-stone-800 leading-snug truncate">{item.nombre}</p>
          <p className="text-xs text-stone-400 truncate mt-0.5">
            {[item.tipoEstructuraNombre, item.tipoFachadaNombre, item.acabadoNombre, dims ? `${dims} mm` : null].filter(Boolean).join(' · ')}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-sm font-bold text-stone-900 tabular-nums">
            {formatCOP(item.precioDelbenUnitario * item.cantidad)}
          </p>
          {item.cantidad > 1 && (
            <p className="text-xs text-stone-400 tabular-nums">
              {formatCOP(item.precioDelbenUnitario)} c/u
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onCambiarCantidad(-0.5)}
            className="tactil flex h-7 w-7 items-center justify-center rounded-md border border-stone-200 text-stone-400 hover:bg-stone-50 hover:text-stone-700 transition-colors"
          >
            <Minus size={11} weight="bold" />
          </button>
          <input
            type="number"
            min="0.1"
            step="0.5"
            value={item.cantidad}
            onChange={(e) => {
              const n = parseFloat(e.target.value)
              if (!isNaN(n) && n > 0) onCambiarCantidad(parseFloat((n - item.cantidad).toFixed(4)))
            }}
            className="w-10 text-center text-xs font-semibold text-stone-700 tabular-nums bg-transparent border-none outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            onClick={() => onCambiarCantidad(0.5)}
            className="tactil flex h-7 w-7 items-center justify-center rounded-md border border-stone-200 text-stone-400 hover:bg-stone-50 hover:text-stone-700 transition-colors"
          >
            <Plus size={11} weight="bold" />
          </button>
        </div>

        <button
          onClick={onEliminar}
          className="tactil shrink-0 rounded-md p-1.5 text-stone-300 hover:bg-red-50 hover:text-red-500 transition-colors"
        >
          <Trash size={15} weight="bold" />
        </button>
      </div>
      {(item.observaciones || item.moduloReferenciaNombre) && (
        <div className="border-t border-stone-100 px-4 py-2.5 bg-stone-50 flex items-center gap-4 flex-wrap text-xs text-stone-400">
          {item.moduloReferenciaNombre && (
            <span>Ref: <span className="text-stone-600">{item.moduloReferenciaNombre}</span></span>
          )}
          {item.observaciones && <span>{item.observaciones}</span>}
        </div>
      )}
    </div>
  )
}
