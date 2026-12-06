import { defaultConfig } from '../../src/domain/defaults'

const titulos = (bu: Parameters<typeof defaultConfig>[0]) => defaultConfig(bu).widgets.map(w => w.titulo)
const slas = (bu: Parameters<typeof defaultConfig>[0]) => defaultConfig(bu).widgets.map(w => w.slaDias)

test('Sanarflix: widgets gerais + etapas, com os SLAs do print', () => {
  expect(titulos('Sanarflix')).toEqual(['Backlog pendente', 'Fora do SLA de resolução', 'Edição', 'Slides', 'Pedagógico', 'Em investigação'])
  expect(slas('Sanarflix')).toEqual([7, 15, 15, 7, 0, 15])
})
test('Pós tem 6 widgets de etapa além dos 2 gerais', () => {
  expect(titulos('Pós').slice(2)).toEqual(['Em análise', 'Aguardando Comunicação', 'Aguardando Coordenador', 'Aguardando regravação', 'Slides', 'Edição'])
})
test('Fellow tem Pedagógico e Edição; Cetrus tem Edição; Todas só os gerais', () => {
  expect(titulos('Fellow').slice(2)).toEqual(['Pedagógico', 'Edição'])
  expect(titulos('Cetrus').slice(2)).toEqual(['Edição'])
  expect(titulos('Todas')).toHaveLength(2)
})
test('ids únicos, versão 1 e Fora do SLA exclui as etapas encerradas', () => {
  for (const bu of ['Pós', 'Fellow', 'Cetrus', 'Sanarflix', 'Todas'] as const) {
    const c = defaultConfig(bu)
    expect(c.versao).toBe(1)
    expect(new Set(c.widgets.map(w => w.id)).size).toBe(c.widgets.length)
  }
  const fora = defaultConfig('Pós').widgets[1]
  expect(fora.filtros.excluirEtapas).toEqual(['Concluído', 'Backlog', 'Sem resolução'])
  expect(fora.agruparPor).toBe('etapa')
  expect(fora.empilharPor).toBe('categoria')
})
