import { ageInDays, filterReports, groupCounts } from '../../src/domain/reports'
import { HOJE, mkReport, mkWidget } from './helpers'

describe('ageInDays', () => {
  test('conta dias corridos até hoje', () => {
    expect(ageInDays('2026-11-19', HOJE)).toBe(15)
    expect(ageInDays('2026-12-04', HOJE)).toBe(0)
  })
  test('data no futuro vira 0, nunca negativa', () => {
    expect(ageInDays('2026-12-10', HOJE)).toBe(0)
  })
  test('sem data ou data inválida devolve null', () => {
    expect(ageInDays(null, HOJE)).toBeNull()
    expect(ageInDays('lixo', HOJE)).toBeNull()
  })
})

describe('filterReports', () => {
  const edicao = [
    mkReport({ dataReport: '2026-11-07' }),
    mkReport({ dataReport: '2026-11-08' }),
    mkReport({ dataReport: '2026-11-08' }),
    mkReport({ dataReport: '2026-11-22' }),
  ]
  test('Edição com SLA 15 conta só os mais antigos que 15 dias', () => {
    const w = mkWidget({ slaDias: 15, filtros: { etapas: ['Edição'] } })
    expect(filterReports(edicao, w, HOJE)).toHaveLength(3)
  })
  test('SLA 0 conta todos, inclusive sem data', () => {
    const rs = [...edicao, mkReport({ dataReport: null })]
    const w = mkWidget({ slaDias: 0, filtros: { etapas: ['Edição'] } })
    expect(filterReports(rs, w, HOJE)).toHaveLength(5)
  })
  test('SLA 7 exclui report sem data', () => {
    const rs = [mkReport({ dataReport: null }), mkReport({ dataReport: '2026-11-01' })]
    expect(filterReports(rs, mkWidget({ slaDias: 7 }), HOJE)).toHaveLength(1)
  })
  test('excluirEtapas mantém uma Etapa inédita', () => {
    const rs = [mkReport({ etapa: 'Revisão final' }), mkReport({ etapa: 'Concluído' }), mkReport({ etapa: 'Backlog' })]
    const w = mkWidget({ filtros: { excluirEtapas: ['Concluído', 'Backlog', 'Sem resolução'] } })
    expect(filterReports(rs, w, HOJE).map(r => r.etapa)).toEqual(['Revisão final'])
  })
  test('filtra por responsável, substatus e tipo de recurso', () => {
    const rs = [
      mkReport({ responsaveis: ['Ana'], substatus: 'Slide', tipoRecurso: 'VIDEO' }),
      mkReport({ responsaveis: ['Bia'], substatus: 'Slide', tipoRecurso: 'VIDEO' }),
      mkReport({ responsaveis: ['Ana'], substatus: 'Edição', tipoRecurso: 'VIDEO' }),
      mkReport({ responsaveis: ['Ana'], substatus: 'Slide', tipoRecurso: 'DOCUMENT' }),
    ]
    const w = mkWidget({ filtros: { responsaveis: ['Ana'], substatus: ['Slide'], tipoRecurso: ['VIDEO'] } })
    expect(filterReports(rs, w, HOJE)).toHaveLength(1)
  })
})

describe('groupCounts', () => {
  test('categoria vazia vira "Sem categoria" e ordena por total desc', () => {
    const rs = [mkReport({ categoria: '' }), mkReport({ categoria: 'Conteúdo' }), mkReport({ categoria: 'Conteúdo' })]
    const g = groupCounts(rs, 'categoria')
    expect(g.map(x => [x.chave, x.total])).toEqual([['Conteúdo', 2], ['Sem categoria', 1]])
  })
  test('responsável com vários nomes conta em cada pessoa; vazio vira "Sem responsável"', () => {
    const rs = [mkReport({ responsaveis: ['Ana', 'Bia'] }), mkReport({ responsaveis: [] })]
    const g = Object.fromEntries(groupCounts(rs, 'responsavel').map(x => [x.chave, x.total]))
    expect(g).toEqual({ Ana: 1, Bia: 1, 'Sem responsável': 1 })
  })
  test('empilharPor categoria: partes somam o total', () => {
    const rs = [
      mkReport({ etapa: 'Slides', categoria: 'Conteúdo' }),
      mkReport({ etapa: 'Slides', categoria: 'Conteúdo' }),
      mkReport({ etapa: 'Slides', categoria: 'Slides' }),
    ]
    const [g] = groupCounts(rs, 'etapa', 'categoria')
    expect(g.total).toBe(3)
    expect(g.partes).toEqual({ Conteúdo: 2, Slides: 1 })
  })
  test('sem empilhar, partes é vazio', () => {
    expect(groupCounts([mkReport()], 'etapa')[0].partes).toEqual({})
  })
})
