import { slug } from '../lib/slug'
import type { BUConfig, Widget } from './types'

export interface ItemLayout {
  i: string
  x: number
  y: number
  w: number
  h: number
}

const LAYOUT_NOVO = { w: 4, h: 3 }

function fundo(config: BUConfig): number {
  return config.widgets.reduce((max, w) => Math.max(max, w.layout.y + w.layout.h), 0)
}

function novoId(config: BUConfig, base: string): string {
  const raiz = slug(base) || 'grafico'
  const usados = new Set(config.widgets.map(w => w.id))
  if (!usados.has(raiz)) return raiz
  let n = 2
  while (usados.has(`${raiz}-${n}`)) n += 1
  return `${raiz}-${n}`
}

/** Aplica as posições vindas da grade. Devolve a MESMA config se nada mudou (evita salvar em loop). */
export function aplicarLayout(config: BUConfig, itens: readonly ItemLayout[]): BUConfig {
  const porId = new Map(itens.map(i => [i.i, i]))
  let mudou = false
  const widgets = config.widgets.map(w => {
    const n = porId.get(w.id)
    if (!n) return w
    const { x, y, w: largura, h } = n
    if (x === w.layout.x && y === w.layout.y && largura === w.layout.w && h === w.layout.h) return w
    mudou = true
    return { ...w, layout: { x, y, w: largura, h } }
  })
  return mudou ? { ...config, widgets } : config
}

export function duplicarWidget(config: BUConfig, id: string): BUConfig {
  const original = config.widgets.find(w => w.id === id)
  if (!original) return config
  const copia: Widget = {
    ...original,
    id: novoId(config, `${original.id}-copia`),
    titulo: `${original.titulo} (cópia)`,
    filtros: structuredClone(original.filtros),
    layout: { x: 0, y: fundo(config), w: original.layout.w, h: original.layout.h },
  }
  return { ...config, widgets: [...config.widgets, copia] }
}

export function excluirWidget(config: BUConfig, id: string): BUConfig {
  return { ...config, widgets: config.widgets.filter(w => w.id !== id) }
}

/** Acrescenta um widget novo no fim; id e posição são sempre calculados aqui. */
export function adicionarWidget(config: BUConfig, rascunho: Omit<Widget, 'id' | 'layout'>): BUConfig {
  const novo: Widget = {
    ...rascunho,
    id: novoId(config, rascunho.titulo),
    layout: { x: 0, y: fundo(config), ...LAYOUT_NOVO },
  }
  return { ...config, widgets: [...config.widgets, novo] }
}

export function substituirWidget(config: BUConfig, widget: Widget): BUConfig {
  return { ...config, widgets: config.widgets.map(w => (w.id === widget.id ? widget : w)) }
}
