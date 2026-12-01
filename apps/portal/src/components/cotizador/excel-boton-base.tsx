'use client'

import { useState } from 'react'
import { MicrosoftExcelLogo } from '@phosphor-icons/react'

// Botón secundario común a los exports Excel (mismo estilo que "Orden de compra PDF").
// `generar` hace el import() dinámico de exceljs: nada de exceljs entra al bundle inicial.

type Props = {
  etiqueta: string
  generar: () => Promise<void>
}

export function ExcelBotonBase({ etiqueta, generar }: Props) {
  const [generando, setGenerando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleClick() {
    setGenerando(true)
    setError(null)
    try {
      await generar()
    } catch (e: unknown) {
      console.error(`[excel] Error generando "${etiqueta}"`, e)
      setError('No se pudo generar el Excel. Intenta de nuevo.')
    } finally {
      setGenerando(false)
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={generando}
        className="tactil flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition-all hover:border-stone-400 hover:bg-stone-50 disabled:opacity-50"
      >
        <MicrosoftExcelLogo size={16} />
        {generando ? 'Generando…' : etiqueta}
      </button>
      {error ? <span role="alert" className="text-xs text-red-600">{error}</span> : null}
    </span>
  )
}
