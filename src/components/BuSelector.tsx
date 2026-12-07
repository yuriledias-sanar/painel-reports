import type { CSSProperties } from 'react'
import type { BUFilter } from '../domain/types'

export const OPCOES_BU: BUFilter[] = ['Todas', 'Pós', 'Fellow', 'Cetrus', 'Sanarflix']

/** Seletor de BU: opções de mesma largura e um só indicador que desliza até a ativa. */
export function BuSelector({ valor, onChange }: { valor: BUFilter; onChange: (bu: BUFilter) => void }) {
  const indice = Math.max(0, OPCOES_BU.indexOf(valor))
  return (
    <div role="group" aria-label="Filtrar por BU" className="seg max-w-full" style={{ '--n': OPCOES_BU.length, '--i': indice } as CSSProperties}>
      <span aria-hidden className="seg-thumb" />
      {OPCOES_BU.map(bu => (
        <button key={bu} type="button" aria-pressed={bu === valor} onClick={() => onChange(bu)} className="seg-opt">
          {bu}
        </button>
      ))}
    </div>
  )
}
