import type { BUConfig, BUFilter, Widget } from './types'

export const ETAPAS_ENCERRADAS = ['Concluído', 'Backlog', 'Sem resolução']

const ETAPAS_POR_BU: Record<BUFilter, string[]> = {
  Sanarflix: ['Edição', 'Slides', 'Pedagógico', 'Em investigação'],
  Pós: ['Em análise', 'Aguardando Comunicação', 'Aguardando Coordenador', 'Aguardando regravação', 'Slides', 'Edição'],
  Fellow: ['Pedagógico', 'Edição'],
  Cetrus: ['Edição'],
  Todas: [],
}

function slaPadraoDaEtapa(etapa: string): number {
  if (etapa === 'Slides') return 7
  if (etapa === 'Pedagógico') return 0
  return 15
}

function slug(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function defaultConfig(bu: BUFilter): BUConfig {
  const widgets: Widget[] = [
    {
      id: 'backlog', titulo: 'Backlog pendente', filtros: { etapas: ['Backlog'] },
      agruparPor: 'categoria', slaDias: 7, layout: { x: 0, y: 0, w: 6, h: 4 },
    },
    {
      id: 'fora-sla', titulo: 'Fora do SLA de resolução', filtros: { excluirEtapas: [...ETAPAS_ENCERRADAS] },
      agruparPor: 'etapa', empilharPor: 'categoria', slaDias: 15, layout: { x: 6, y: 0, w: 6, h: 4 },
    },
  ]
  ETAPAS_POR_BU[bu].forEach((etapa, i) => {
    widgets.push({
      id: `etapa-${slug(etapa)}`, titulo: etapa, filtros: { etapas: [etapa] },
      agruparPor: 'categoria', slaDias: slaPadraoDaEtapa(etapa),
      layout: { x: (i % 3) * 4, y: 4 + Math.floor(i / 3) * 3, w: 4, h: 3 },
    })
  })
  return { versao: 1, widgets }
}
