/**
 * Lógica da função `reports` (sem nada específico do Deno, para poder ser testada no Vitest).
 *
 * Pública de propósito (verify_jwt = false): os dados já são públicos no site. Proteção contra abuso:
 * o resultado fica guardado por 1 minuto e consultas simultâneas dividem uma só ida ao monday, então o monday
 * recebe no máximo 1 chamada por minuto por instância, não importa quantos cliquem. Se o monday falhar, devolve
 * a cópia anterior (marcada STALE) em vez de erro. Detalhes de erro ficam só no log, nunca na resposta.
 */

export const ORIGENS_PERMITIDAS = ['https://yuriledias-sanar.github.io', 'http://127.0.0.1:5173', 'http://localhost:5173']
export const VALIDADE_MS = 60_000

export interface Dependencias {
  /** Token do monday (secret da função). */
  token: () => string | undefined
  /** Busca no monday e devolve o JSON pronto: { geradoEm, fonte, reports }. */
  buscar: (token: string) => Promise<string>
  agora?: () => number
  origens?: string[]
  log?: (msg: string) => void
}

export function criarHandler({ token, buscar, agora = Date.now, origens = ORIGENS_PERMITIDAS, log = console.error }: Dependencias) {
  let copia: { em: number; corpo: string } | null = null
  let emVoo: Promise<string> | null = null

  return async function handler(req: Request): Promise<Response> {
    const origem = req.headers.get('origin') ?? ''
    const base: Record<string, string> = {
      Vary: 'Origin',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'content-type',
      'Cache-Control': 'no-store',
    }
    if (origens.includes(origem)) base['Access-Control-Allow-Origin'] = origem

    const json = (status: number, corpo: unknown, extra: Record<string, string> = {}) =>
      new Response(typeof corpo === 'string' ? corpo : JSON.stringify(corpo), { status, headers: { ...base, 'Content-Type': 'application/json; charset=utf-8', ...extra } })

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: base })
    if (req.method !== 'GET') return json(405, { erro: 'Use GET.' })

    const t = token()
    if (!t) {
      log('MONDAY_API_TOKEN não configurado na função')
      return json(503, { erro: 'Função ainda não configurada.' })
    }

    if (copia && agora() - copia.em < VALIDADE_MS) return json(200, copia.corpo, { 'X-Cache': 'HIT' })

    try {
      emVoo ??= buscar(t).finally(() => { emVoo = null })
      const corpo = await emVoo
      copia = { em: agora(), corpo }
      return json(200, corpo, { 'X-Cache': 'MISS' })
    } catch (e) {
      log(`falha ao consultar o monday: ${e instanceof Error ? e.message : String(e)}`)
      if (copia) return json(200, copia.corpo, { 'X-Cache': 'STALE' })
      return json(502, { erro: 'Não foi possível consultar o monday agora.' })
    }
  }
}
