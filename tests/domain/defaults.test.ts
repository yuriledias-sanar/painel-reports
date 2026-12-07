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
test('Fellow tem Pedagógico e Edição; Cetrus tem Edição; Todas tem as etapas de todas as BUs', () => {
  expect(titulos('Fellow').slice(2)).toEqual(['Pedagógico', 'Edição'])
  expect(titulos('Cetrus').slice(2)).toEqual(['Edição'])
  expect(titulos('Todas').slice(2)).toEqual([
    'Em análise', 'Aguardando Comunicação', 'Aguardando Coordenador', 'Aguardando regravação', 'Slides', 'Edição', 'Pedagógico', 'Em investigação',
  ])
})
test('a última linha de cartões se estica: nenhuma BU deixa buraco na grade de 12 colunas', () => {
  for (const bu of ['Pós', 'Fellow', 'Cetrus', 'Sanarflix', 'Todas'] as const) {
    const etapas = defaultConfig(bu).widgets.slice(2)
    const linhas = new Map<number, number>()
    for (const w of etapas) linhas.set(w.layout.y, (linhas.get(w.layout.y) ?? 0) + w.layout.w)
    for (const soma of linhas.values()) expect(soma).toBe(12)
  }
  expect(defaultConfig('Todas').widgets.slice(-2).map(w => w.layout.w)).toEqual([6, 6])
  expect(defaultConfig('Sanarflix').widgets.at(-1)?.layout).toMatchObject({ x: 0, w: 12 })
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
