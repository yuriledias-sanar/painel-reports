import { SnapshotDataSource } from '../../src/data/snapshotDataSource'
import { defaultConfig } from '../../src/domain/defaults'
import type { BUConfig } from '../../src/domain/types'

function memoria(): Storage {
  const m = new Map<string, string>()
  return {
    getItem: k => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: k => void m.delete(k),
    clear: () => m.clear(),
    key: i => [...m.keys()][i] ?? null,
    get length() { return m.size },
  }
}

const KEY = (bu: string) => `painel-reports:config:v1:${bu}`

test('salvar e carregar devolve a mesma config, separada por BU', async () => {
  const ds = new SnapshotDataSource({ storage: memoria() })
  const c: BUConfig = defaultConfig('Sanarflix')
  c.widgets[0].slaDias = 3
  await ds.saveConfig('Sanarflix', c)
  expect(await ds.loadConfig('Sanarflix')).toEqual(c)
  expect(await ds.loadConfig('Pós')).toEqual(defaultConfig('Pós'))
})

test('sem nada salvo devolve o padrão', async () => {
  const ds = new SnapshotDataSource({ storage: memoria() })
  expect(await ds.loadConfig('Fellow')).toEqual(defaultConfig('Fellow'))
})

test.each([
  ['JSON quebrado', '{quebrado'],
  ['versão desconhecida', JSON.stringify({ versao: 99, widgets: [] })],
  ['widgets que não é array', JSON.stringify({ versao: 1, widgets: 'x' })],
  ['widget sem slaDias numérico', JSON.stringify({ versao: 1, widgets: [{ id: 'a', titulo: 'A', slaDias: 'x', layout: { x: 0, y: 0, w: 1, h: 1 } }] })],
  ['slaDias negativo', JSON.stringify({ versao: 1, widgets: [{ id: 'a', titulo: 'A', filtros: {}, agruparPor: 'categoria', slaDias: -2, layout: { x: 0, y: 0, w: 1, h: 1 } }] })],
])('config salva inválida (%s) cai no padrão', async (_nome, bruto) => {
  const st = memoria()
  st.setItem(KEY('Cetrus'), bruto)
  const ds = new SnapshotDataSource({ storage: st })
  expect(await ds.loadConfig('Cetrus')).toEqual(defaultConfig('Cetrus'))
})

test('Storage que lança exceção não quebra load nem save', async () => {
  const quebrado = {
    getItem: () => { throw new Error('bloqueado') },
    setItem: () => { throw new Error('bloqueado') },
    removeItem: () => { throw new Error('bloqueado') },
  } as unknown as Storage
  const ds = new SnapshotDataSource({ storage: quebrado })
  expect(await ds.loadConfig('Pós')).toEqual(defaultConfig('Pós'))
  await expect(ds.saveConfig('Pós', defaultConfig('Pós'))).resolves.toBeUndefined()
})

test('resetConfig apaga o salvo e devolve o padrão', async () => {
  const st = memoria()
  const ds = new SnapshotDataSource({ storage: st })
  const c = defaultConfig('Sanarflix')
  c.widgets[0].slaDias = 3
  await ds.saveConfig('Sanarflix', c)
  expect(await ds.resetConfig('Sanarflix')).toEqual(defaultConfig('Sanarflix'))
  expect(st.getItem(KEY('Sanarflix'))).toBeNull()
})

test('loadReports devolve os reports e a data de geração do arquivo', async () => {
  const fetchFn = (async () => new Response(JSON.stringify({ geradoEm: '2026-12-04T10:00:00Z', fonte: 'teste', reports: [{ id: '1' }, { id: '2' }] }))) as typeof fetch
  const ds = new SnapshotDataSource({ storage: memoria(), fetchFn, url: '/x.json' })
  const { reports, geradoEm } = await ds.loadReports()
  expect(reports.map(r => r.id)).toEqual(['1', '2'])
  expect(geradoEm).toBe('2026-12-04T10:00:00Z')
})

test('loadReports falha com mensagem clara se o arquivo não carrega', async () => {
  const fetchFn = (async () => new Response('nope', { status: 404 })) as typeof fetch
  const ds = new SnapshotDataSource({ storage: memoria(), fetchFn, url: '/x.json' })
  await expect(ds.loadReports()).rejects.toThrow(/dados/i)
})

test('loadReports pede a revalidação ao servidor (sem usar cópia velha do cache do navegador)', async () => {
  const fetchFn = vi.fn(async () => new Response(JSON.stringify({ geradoEm: '2026-12-07T10:00:00Z', fonte: 'teste', reports: [] })))
  const ds = new SnapshotDataSource({ storage: memoria(), fetchFn: fetchFn as unknown as typeof fetch, url: '/x.json' })
  await ds.loadReports()
  expect(fetchFn).toHaveBeenCalledWith('/x.json', { cache: 'no-cache' })
})

describe('loadReportsAoVivo', () => {
  const resposta = (corpo: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(corpo), { status }))
  const montar = (fetchFn: ReturnType<typeof resposta>, urlAoVivo = 'https://f.test/reports') =>
    new SnapshotDataSource({ storage: memoria(), fetchFn: fetchFn as unknown as typeof fetch, urlAoVivo })

  test('chama a função sem cache e devolve os reports', async () => {
    const fetchFn = resposta({ geradoEm: '2026-12-07T17:59:00.000Z', fonte: 'API monday (ao vivo)', reports: [{ id: '1' }] })
    const r = await montar(fetchFn).loadReportsAoVivo()
    expect(fetchFn).toHaveBeenCalledWith('https://f.test/reports', { cache: 'no-store' })
    expect(r).toEqual({ reports: [{ id: '1' }], geradoEm: '2026-12-07T17:59:00.000Z' })
  })

  test.each([
    ['status de erro', () => resposta({ erro: 'x' }, 503)],
    ['resposta sem reports', () => resposta({ geradoEm: '2026-12-07T17:59:00.000Z' })],
    ['resposta sem data', () => resposta({ reports: [] })],
  ])('lança quando a função devolve %s', async (_n, mk) => {
    await expect(montar(mk()).loadReportsAoVivo()).rejects.toThrow()
  })

  test('com urlAoVivo vazia, a consulta está desligada e nem chama a rede', async () => {
    const fetchFn = resposta({})
    await expect(montar(fetchFn, '').loadReportsAoVivo()).rejects.toThrow(/desligada/)
    expect(fetchFn).not.toHaveBeenCalled()
  })
})
