import { reportsDaFatia } from '../../src/domain/slice'
import { HOJE, mkReport, mkWidget } from './helpers'

const rs = [
  mkReport({ etapa: 'Slides', categoria: 'Conteúdo', dataReport: '2026-11-01' }),
  mkReport({ etapa: 'Slides', categoria: 'Conteúdo', dataReport: '2026-11-02' }),
  mkReport({ etapa: 'Slides', categoria: 'Slides', dataReport: '2026-11-03' }),
  mkReport({ etapa: 'Slides', categoria: 'Alternativa', dataReport: '2026-11-04' }),
  mkReport({ etapa: 'Slides', categoria: 'Gabarito', dataReport: '2026-11-04' }),
  mkReport({ etapa: 'Slides', categoria: 'Conteúdo', dataReport: '2026-12-03' }), // recente demais para SLA 15
  mkReport({ etapa: 'Edição', categoria: 'Conteúdo', dataReport: '2026-11-01' }),
]
const pilha = mkWidget({ filtros: { etapas: ['Slides'] }, agruparPor: 'etapa', empilharPor: 'categoria', slaDias: 15 })

test('barra inteira: todos os reports do grupo que passam no SLA', () => {
  expect(reportsDaFatia(rs, pilha, HOJE, 'Slides')).toHaveLength(5)
})
test('segmento da pilha: só a categoria clicada', () => {
  expect(reportsDaFatia(rs, pilha, HOJE, 'Slides', 'Conteúdo')).toHaveLength(2)
})
test('segmento "Outras" reúne as categorias sem cor própria', () => {
  expect(reportsDaFatia(rs, pilha, HOJE, 'Slides', 'Outras').map(r => r.categoria).sort()).toEqual(['Alternativa', 'Gabarito'])
})
test('gráfico simples agrupado por categoria', () => {
  const w = mkWidget({ filtros: { etapas: ['Slides'] }, agruparPor: 'categoria', slaDias: 0 })
  expect(reportsDaFatia(rs, w, HOJE, 'Alternativa')).toHaveLength(1)
})
test('agrupado por responsável: uma pessoa e "Sem responsável"', () => {
  const r2 = [mkReport({ responsaveis: ['Ana', 'Bia'] }), mkReport({ responsaveis: [] })]
  const w = mkWidget({ agruparPor: 'responsavel', slaDias: 0 })
  expect(reportsDaFatia(r2, w, HOJE, 'Bia')).toHaveLength(1)
  expect(reportsDaFatia(r2, w, HOJE, 'Sem responsável')).toHaveLength(1)
})
