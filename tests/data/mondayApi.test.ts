import { buscarItens, paraReports } from '../../src/data/mondayApi'
import { COL, type RawItem } from '../../src/data/transform'

const item = (id: string, etapa: string, nucleo = 'Pós'): RawItem => ({
  id, name: `Aula ${id}`, url: `https://monday.test/${id}`,
  columns: { [COL.etapa]: etapa, [COL.nucleo]: nucleo, [COL.categoria]: 'Slides', [COL.responsavel]: 'Ana, joao@gmail.com, bia@sanar.com' },
})
const bruto = (it: RawItem) => ({ id: it.id, name: it.name, url: it.url, column_values: Object.entries(it.columns).map(([id, text]) => ({ id, text })) })

function monday(paginas: RawItem[][]) {
  const chamadas: { query: string; variables?: Record<string, unknown>; auth: string }[] = []
  const fetchFn = (async (_url: string, init: RequestInit) => {
    const b = JSON.parse(String(init.body))
    chamadas.push({ query: b.query, variables: b.variables, auth: (init.headers as Record<string, string>).Authorization })
    const i = chamadas.length - 1
    const itens = paginas[i].map(bruto)
    const cursor = i < paginas.length - 1 ? `c${i}` : null
    return new Response(JSON.stringify({ data: i === 0 ? { boards: [{ items_page: { cursor, items: itens } }] } : { next_items_page: { cursor, items: itens } } }))
  }) as unknown as typeof fetch
  return { fetchFn, chamadas }
}

test('pagina o board usando o cursor e junta os itens, mandando o token', async () => {
  const { fetchFn, chamadas } = monday([[item('1', 'Edição'), item('2', 'Slides')], [item('3', 'Edição')]])
  const itens = await buscarItens('tok', { fetchFn })
  expect(itens.map(i => i.id)).toEqual(['1', '2', '3'])
  expect(chamadas).toHaveLength(2)
  expect(chamadas[0].auth).toBe('tok')
  expect(chamadas[1].variables).toEqual({ c: 'c0' })
})

test('por padrão pede só os abertos; com todos não filtra a etapa', async () => {
  const a = monday([[item('1', 'Edição')]])
  await buscarItens('t', { fetchFn: a.fetchFn })
  expect(a.chamadas[0].query).toContain('not_any_of')
  const b = monday([[item('1', 'Edição')]])
  await buscarItens('t', { fetchFn: b.fetchFn, todos: true })
  expect(b.chamadas[0].query).not.toContain('not_any_of')
})

test('erro da API vira exceção', async () => {
  const fetchFn = (async () => new Response(JSON.stringify({ errors: [{ message: 'Not Authenticated' }] }), { status: 401 })) as unknown as typeof fetch
  await expect(buscarItens('ruim', { fetchFn })).rejects.toThrow(/Not Authenticated/)
})

test('paraReports tira concluídos e núcleos desconhecidos, ordena por id e remove e-mails pessoais', () => {
  const rs = paraReports([item('20', 'Edição'), item('3', 'Concluído'), item('10', 'Slides'), item('4', 'Edição', 'Outro')])
  expect(rs.map(r => r.id)).toEqual(['10', '20'])
  expect(rs[0].responsaveis).toEqual(['Ana', 'bia@sanar.com'])
  expect(paraReports([item('3', 'Concluído')], true)).toHaveLength(1)
})
