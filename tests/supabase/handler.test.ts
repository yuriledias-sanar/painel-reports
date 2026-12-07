import { criarHandler, VALIDADE_MS } from '../../supabase/functions/reports/handler'

const SITE = 'https://yuriledias-sanar.github.io'
const corpoDe = (n: number) => JSON.stringify({ geradoEm: `2026-12-07T10:00:0${n}.000Z`, fonte: 'teste', reports: [{ id: String(n) }] })

function montar(opts: { token?: string | undefined; buscar?: (t: string) => Promise<string> } = {}) {
  let agora = 1_000_000
  let n = 0
  const buscar = vi.fn(opts.buscar ?? (async () => corpoDe(++n)))
  const log = vi.fn()
  const h = criarHandler({ token: () => ('token' in opts ? opts.token : 'segredo'), buscar, agora: () => agora, log })
  const get = (origin = SITE, method = 'GET') => h(new Request('https://x.supabase.co/functions/v1/reports', { method, headers: origin ? { origin } : {} }))
  return { buscar, log, get, passar: (ms: number) => { agora += ms } }
}

test('devolve o JSON do monday e libera CORS só para o site e o dev local', async () => {
  const { get } = montar()
  const r = await get()
  expect(r.status).toBe(200)
  expect(r.headers.get('access-control-allow-origin')).toBe(SITE)
  expect(r.headers.get('x-cache')).toBe('MISS')
  expect((await r.json()).reports).toHaveLength(1)
  expect((await get('http://localhost:5173')).headers.get('access-control-allow-origin')).toBe('http://localhost:5173')
  expect((await get('https://outro-site.com')).headers.get('access-control-allow-origin')).toBeNull()
  expect((await get('')).headers.get('access-control-allow-origin')).toBeNull()
})

test('guarda o resultado por 1 minuto: muitos cliques, uma só ida ao monday', async () => {
  const { get, buscar, passar } = montar()
  await get(); await get(); await get()
  expect(buscar).toHaveBeenCalledTimes(1)
  expect((await get()).headers.get('x-cache')).toBe('HIT')
  passar(VALIDADE_MS + 1)
  const r = await get()
  expect(buscar).toHaveBeenCalledTimes(2)
  expect(r.headers.get('x-cache')).toBe('MISS')
})

test('consultas simultâneas dividem a mesma ida ao monday', async () => {
  let liberar!: (v: string) => void
  const { get, buscar } = montar({ buscar: () => new Promise<string>(ok => { liberar = ok }) })
  const todas = Promise.all([get(), get(), get()])
  await Promise.resolve()
  liberar(corpoDe(1))
  const rs = await todas
  expect(buscar).toHaveBeenCalledTimes(1)
  expect(rs.every(r => r.status === 200)).toBe(true)
})

test('se o monday falhar com cópia anterior, devolve a cópia (STALE); sem cópia, 502 sem detalhes', async () => {
  let falhar = false
  const { get, passar, log } = montar({ buscar: async () => { if (falhar) throw new Error('monday API: token inválido'); return corpoDe(1) } })
  const sem = montar({ buscar: async () => { throw new Error('monday API: token inválido') } })
  const r502 = await sem.get()
  expect(r502.status).toBe(502)
  expect(await r502.text()).not.toMatch(/token inválido/)
  expect(sem.log).toHaveBeenCalledWith(expect.stringContaining('token inválido'))

  await get()
  falhar = true
  passar(VALIDADE_MS + 1)
  const r = await get()
  expect(r.status).toBe(200)
  expect(r.headers.get('x-cache')).toBe('STALE')
  expect(log).toHaveBeenCalled()
})

test('sem token configurado responde 503 e não chama o monday', async () => {
  const { get, buscar } = montar({ token: undefined })
  const r = await get()
  expect(r.status).toBe(503)
  expect(buscar).not.toHaveBeenCalled()
})

test('OPTIONS (preflight) responde 204; outros métodos, 405', async () => {
  const { get } = montar()
  expect((await get(SITE, 'OPTIONS')).status).toBe(204)
  expect((await get(SITE, 'POST')).status).toBe(405)
})
