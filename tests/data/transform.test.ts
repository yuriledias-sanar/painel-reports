import { COL, toReport, type RawItem } from '../../src/data/transform'

function item(cols: Record<string, string | null> = {}): RawItem {
  return {
    id: '123', name: 'Trypanosoma cruzi', url: 'https://monday.test/pulses/123',
    columns: { [COL.nucleo]: 'Pós', [COL.etapa]: 'Edição', [COL.dataReport]: '2026-11-07', ...cols },
  }
}

test('usa a Categoria Revisada e guarda a original', () => {
  const r = toReport(item({ [COL.categoria]: 'Slides', [COL.categoriaRevisada]: 'Conteúdo' }))!
  expect(r.categoria).toBe('Conteúdo')
  expect(r.categoriaOriginal).toBe('Slides')
})

test('sem revisada, usa a categoria original', () => {
  const r = toReport(item({ [COL.categoria]: 'Slides', [COL.categoriaRevisada]: '' }))!
  expect(r.categoria).toBe('Slides')
})

test('Responsável: mantém nomes e e-mails @sanar.com, descarta e-mails de fora', () => {
  const r = toReport(item({ [COL.responsavel]: 'Fernanda Araujo dos santos, alexandre.camara@usp.br, gustavo.almeida@sanar.com' }))!
  expect(r.responsaveis).toEqual(['Fernanda Araujo dos santos', 'gustavo.almeida@sanar.com'])
})

test('Núcleo vazio ou desconhecido devolve null', () => {
  expect(toReport(item({ [COL.nucleo]: '' }))).toBeNull()
  expect(toReport(item({ [COL.nucleo]: 'Outra' }))).toBeNull()
})

test('nunca carrega dados pessoais do aluno', () => {
  const r = toReport(item({
    text_mknzrrv9: 'Aluno Fulano', text_mknzzs43: 'fulano@gmail.com', text_mknzvvds: '(31) 99999-0000',
    text_mknh1sr4: '60c6248e0afa4f0026ed48dc', long_text_mknkpv4s: 'Meu telefone é 31 99999-0000',
  }))!
  const json = JSON.stringify(r)
  expect(json).not.toMatch(/Fulano|fulano@|99999|60c6248e|Meu telefone/)
  for (const k of ['nome', 'email', 'telefone', 'idUsuario', 'descricao']) expect(r).not.toHaveProperty(k)
})

test('preserva id, url e data; vazios viram null nos opcionais', () => {
  const r = toReport(item({ [COL.curso]: '', [COL.professor]: 'Rafael Calazans' }))!
  expect(r).toMatchObject({ id: '123', titulo: 'Trypanosoma cruzi', bu: 'Pós', etapa: 'Edição', dataReport: '2026-11-07', url: 'https://monday.test/pulses/123', curso: null, professor: 'Rafael Calazans' })
})
