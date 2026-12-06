import type { BUConfig, Report, Widget } from '../domain/types'
import { WidgetCard } from './WidgetCard'

interface Props {
  config: BUConfig
  reports: Report[]
  hoje?: Date
  onConfigChange: (c: BUConfig) => void
  onSelectSlice?: (widget: Widget, chave: string, parte?: string) => void
}

const ALTURA_LINHA = 90

export function Dashboard({ config, reports, hoje = new Date(), onConfigChange, onSelectSlice }: Props) {
  const ordenados = [...config.widgets].sort((a, b) => a.layout.y - b.layout.y || a.layout.x - b.layout.x)
  const trocar = (w: Widget) => onConfigChange({ ...config, widgets: config.widgets.map(x => (x.id === w.id ? w : x)) })
  return (
    <div className="grid grid-cols-12 gap-4">
      {ordenados.map(w => (
        <div key={w.id} style={{ gridColumn: `span ${w.layout.w} / span ${w.layout.w}`, height: w.layout.h * ALTURA_LINHA }}>
          <WidgetCard widget={w} reports={reports} hoje={hoje} onChange={trocar} onSelectSlice={(c, p) => onSelectSlice?.(w, c, p)} />
        </div>
      ))}
    </div>
  )
}
