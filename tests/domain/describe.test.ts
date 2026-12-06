import { descreverFiltros } from '../../src/domain/describe'
import { mkWidget } from './helpers'

test('etapa única com SLA', () => {
  expect(descreverFiltros(mkWidget({ filtros: { etapas: ['Backlog'] }, slaDias: 7 }))).toBe('Etapa: Backlog · criadas há mais de 7 dias')
})
test('SLA 1 fica no singular e SLA 0 não menciona idade', () => {
  expect(descreverFiltros(mkWidget({ filtros: { etapas: ['Edição'] }, slaDias: 1 }))).toBe('Etapa: Edição · criadas há mais de 1 dia')
  expect(descreverFiltros(mkWidget({ filtros: { etapas: ['Pedagógico'] }, slaDias: 0 }))).toBe('Etapa: Pedagógico')
})
test('exclusão de etapas e várias etapas', () => {
  expect(descreverFiltros(mkWidget({ filtros: { excluirEtapas: ['Concluído', 'Backlog'] }, slaDias: 15 })))
    .toBe('Etapas abertas, exceto Concluído, Backlog · criadas há mais de 15 dias')
  expect(descreverFiltros(mkWidget({ filtros: { etapas: ['Slides', 'Edição'] } }))).toBe('Etapas: Slides, Edição')
})
test('responsável, substatus e tipo de recurso', () => {
  expect(descreverFiltros(mkWidget({ filtros: { responsaveis: ['Ana'], substatus: ['Slide'], tipoRecurso: ['VIDEO'] } })))
    .toBe('Responsável: Ana · Substatus: Slide · Recurso: VIDEO')
})
test('sem filtros', () => {
  expect(descreverFiltros(mkWidget())).toBe('Todos os reports')
})
