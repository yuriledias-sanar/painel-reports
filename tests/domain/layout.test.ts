import { defaultConfig } from '../../src/domain/defaults'
import { adicionarWidget, aplicarLayout, duplicarWidget, excluirWidget, substituirWidget } from '../../src/domain/layout'
import type { BUConfig } from '../../src/domain/types'

const base = (): BUConfig => defaultConfig('Sanarflix')
const fundo = (c: BUConfig) => Math.max(...c.widgets.map(w => w.layout.y + w.layout.h))

describe('aplicarLayout', () => {
  test('layout idêntico devolve a mesma config (evita salvar em loop)', () => {
    const c = base()
    const itens = c.widgets.map(w => ({ i: w.id, ...w.layout }))
    expect(aplicarLayout(c, itens)).toBe(c)
  })
  test('posições novas são aplicadas só aos ids informados; ids desconhecidos são ignorados', () => {
    const c = base()
    const r = aplicarLayout(c, [{ i: 'backlog', x: 6, y: 1, w: 3, h: 5 }, { i: 'fantasma', x: 0, y: 0, w: 1, h: 1 }])
    expect(r.widgets.find(w => w.id === 'backlog')!.layout).toEqual({ x: 6, y: 1, w: 3, h: 5 })
    expect(r.widgets.find(w => w.id === 'fora-sla')!.layout).toEqual(c.widgets[1].layout)
    expect(r.widgets).toHaveLength(c.widgets.length)
  })
})

describe('duplicarWidget', () => {
  test('cria cópia com id novo, título "(cópia)", filtros independentes, embaixo do painel', () => {
    const c = base()
    const r = duplicarWidget(c, 'backlog')
    expect(r.widgets).toHaveLength(c.widgets.length + 1)
    const copia = r.widgets[r.widgets.length - 1]
    expect(copia.titulo).toBe('Backlog pendente (cópia)')
    expect(new Set(r.widgets.map(w => w.id)).size).toBe(r.widgets.length)
    expect(copia.filtros).toEqual(c.widgets[0].filtros)
    expect(copia.filtros).not.toBe(c.widgets[0].filtros)
    expect(copia.layout.y).toBe(fundo(c))
    expect(copia.slaDias).toBe(7)
  })
  test('duplicar duas vezes gera ids distintos', () => {
    const r = duplicarWidget(duplicarWidget(base(), 'backlog'), 'backlog')
    expect(new Set(r.widgets.map(w => w.id)).size).toBe(r.widgets.length)
  })
  test('id inexistente não muda nada', () => {
    const c = base()
    expect(duplicarWidget(c, 'nao-existe')).toBe(c)
  })
})

test('excluirWidget remove só o widget pedido', () => {
  const c = base()
  const r = excluirWidget(c, 'backlog')
  expect(r.widgets.map(w => w.id)).toEqual(c.widgets.slice(1).map(w => w.id))
})

describe('adicionarWidget', () => {
  const rascunho = { titulo: 'Novo gráfico', filtros: { etapas: ['Edição'] }, agruparPor: 'categoria' as const, slaDias: 7 }
  test('entra no fim com id único e layout padrão 4×3 embaixo', () => {
    const c = base()
    const r = adicionarWidget(c, rascunho)
    const novo = r.widgets[r.widgets.length - 1]
    expect(novo).toMatchObject({ titulo: 'Novo gráfico', slaDias: 7, layout: { x: 0, y: fundo(c), w: 4, h: 3 } })
    expect(c.widgets.map(w => w.id)).not.toContain(novo.id)
  })
  test('mesmo título duas vezes gera ids únicos', () => {
    const r = adicionarWidget(adicionarWidget(base(), rascunho), rascunho)
    expect(new Set(r.widgets.map(w => w.id)).size).toBe(r.widgets.length)
  })
})

test('substituirWidget troca o widget de mesmo id e mantém a ordem', () => {
  const c = base()
  const editado = { ...c.widgets[2], titulo: 'Outro nome', slaDias: 99 }
  const r = substituirWidget(c, editado)
  expect(r.widgets[2]).toEqual(editado)
  expect(r.widgets.map(w => w.id)).toEqual(c.widgets.map(w => w.id))
})
