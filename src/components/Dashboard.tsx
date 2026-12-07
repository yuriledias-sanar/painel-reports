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

/** Abaixo disso o grid de 12 colunas espreme os cartões: eles viram uma pilha, na ordem da grade. */
const LARGURA_MINIMA_DA_GRADE = 900

export function Dashboard({ config, reports, hoje = new Date(), onConfigChange, onSelectSlice, onEditar }: Props) {
  const { width, containerRef, mounted } = useContainerWidth({ initialWidth: 1200 })
  const layout = config.widgets.map(w => ({ i: w.id, ...w.layout, minW: 2, minH: 2 }))
  const pilha = width > 0 && width < LARGURA_MINIMA_DA_GRADE
  const trocar = (w: Widget) => onConfigChange({ ...config, widgets: config.widgets.map(x => (x.id === w.id ? w : x)) })

  const cartao = (w: Widget) => (
    <WidgetCard
      widget={w} reports={reports} hoje={hoje} onChange={trocar}
      onSelectSlice={(c, p) => onSelectSlice?.(w, c, p)}
      onEditar={onEditar && (() => onEditar(w))}
      onDuplicar={() => onConfigChange(duplicarWidget(config, w.id))}
      onExcluir={() => onConfigChange(excluirWidget(config, w.id))}
    />
  )
  const naOrdemDaGrade = [...config.widgets].sort((a, b) => a.layout.y - b.layout.y || a.layout.x - b.layout.x)

  return (
    <div ref={containerRef as RefObject<HTMLDivElement>}>
      {mounted && pilha && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {naOrdemDaGrade.map(w => <div key={w.id} className={w.empilharPor ? 'h-[460px]' : 'h-[380px]'}>{cartao(w)}</div>)}
        </div>
      )}
      {mounted && !pilha && (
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
          {config.widgets.map(w => <div key={w.id}>{cartao(w)}</div>)}
        </ReactGridLayout>
      )}
    </div>
  )
}
