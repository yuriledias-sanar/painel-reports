import type { RefObject } from 'react'
import ReactGridLayout, { useContainerWidth } from 'react-grid-layout'
import { aplicarLayout, duplicarWidget, excluirWidget } from '../domain/layout'
import type { BUConfig, Report, Widget } from '../domain/types'
import { WidgetCard } from './WidgetCard'

interface Props {
  config: BUConfig
  reports: Report[]
  hoje?: Date
  onConfigChange: (c: BUConfig) => void
  onSelectSlice?: (widget: Widget, chave: string, parte?: string) => void
  onEditar?: (widget: Widget) => void
}

export function Dashboard({ config, reports, hoje = new Date(), onConfigChange, onSelectSlice, onEditar }: Props) {
  const { width, containerRef, mounted } = useContainerWidth({ initialWidth: 1200 })
  const layout = config.widgets.map(w => ({ i: w.id, ...w.layout, minW: 2, minH: 2 }))
  const trocar = (w: Widget) => onConfigChange({ ...config, widgets: config.widgets.map(x => (x.id === w.id ? w : x)) })

  return (
    <div ref={containerRef as RefObject<HTMLDivElement>}>
      {mounted && (
        <ReactGridLayout
          width={width}
          layout={layout}
          gridConfig={{ cols: 12, rowHeight: 80, margin: [16, 16] }}
          dragConfig={{ handle: '.widget-drag-handle' }}
          resizeConfig={{ handles: ['se'] }}
          onLayoutChange={itens => {
            const nova = aplicarLayout(config, itens)
            if (nova !== config) onConfigChange(nova)
          }}
        >
          {config.widgets.map(w => (
            <div key={w.id}>
              <WidgetCard
                widget={w} reports={reports} hoje={hoje} onChange={trocar}
                onSelectSlice={(c, p) => onSelectSlice?.(w, c, p)}
                onEditar={onEditar && (() => onEditar(w))}
                onDuplicar={() => onConfigChange(duplicarWidget(config, w.id))}
                onExcluir={() => onConfigChange(excluirWidget(config, w.id))}
              />
            </div>
          ))}
        </ReactGridLayout>
      )}
    </div>
  )
}
