import { slug } from '../lib/slug'
import type { BUConfig, BUFilter, Widget } from './types'

export const ETAPAS_ENCERRADAS = ['Concluído', 'Backlog', 'Sem resolução']

const ETAPAS_POR_BU: Record<BUFilter, string[]> = {
  Sanarflix: ['Edição', 'Slides', 'Pedagógico', 'Em investigação'],
  Pós: ['Em análise', 'Aguardando Comunicação', 'Aguardando Coordenador', 'Aguardando regravação', 'Slides', 'Edição'],
  Fellow: ['Pedagógico', 'Edição'],
  Cetrus: ['Edição'],
  // "Todas" mostra a mesma coleção de etapas de todas as BUs, das mais urgentes às menos.
  Todas: ['Em análise', 'Aguardando Comunicação', 'Aguardando Coordenador', 'Aguardando regravação', 'Slides', 'Edição', 'Pedagógico', 'Em investigação'],
}

function slaPadraoDaEtapa(etapa: string): number {
  if (etapa === 'Slides') return 7
  if (etapa === 'Pedagógico') return 0
  return 15
}

const POR_LINHA = 3

/** Posição do cartão `i` de `n` na grade de 12 colunas: 3 por linha, e a última linha se estica para não deixar buraco. */
function posicaoDaEtapa(i: number, n: number) {
  const linha = Math.floor(i / POR_LINHA)
  const naLinha = Math.min(POR_LINHA, n - linha * POR_LINHA)
  const w = 12 / naLinha
  return { x: (i % POR_LINHA) * w, y: 4 + linha * 4, w, h: 4 }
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
  const etapas = ETAPAS_POR_BU[bu]
  etapas.forEach((etapa, i) => {
    widgets.push({
      id: `etapa-${slug(etapa)}`, titulo: etapa, filtros: { etapas: [etapa] },
      agruparPor: 'categoria', slaDias: slaPadraoDaEtapa(etapa),
      layout: posicaoDaEtapa(i, etapas.length),
    })
  })
  return { versao: 1, widgets }
}
