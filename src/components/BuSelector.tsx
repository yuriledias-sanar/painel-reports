import type { BUFilter } from '../domain/types'
import { cn } from '../lib/utils'

export const OPCOES_BU: BUFilter[] = ['Todas', 'Pós', 'Fellow', 'Cetrus', 'Sanarflix']

export function BuSelector({ valor, onChange }: { valor: BUFilter; onChange: (bu: BUFilter) => void }) {
  return (
    <div role="group" aria-label="Filtrar por BU" className="inline-flex rounded-lg border border-line bg-surface p-1">
      {OPCOES_BU.map(bu => (
        <button
          key={bu} type="button" aria-pressed={bu === valor} onClick={() => onChange(bu)}
          className={cn('rounded-md px-3 py-1.5 text-sm font-medium', bu === valor ? 'bg-accent text-surface' : 'text-muted hover:text-ink')}
        >
          {bu}
        </button>
      ))}
    </div>
  )
}
