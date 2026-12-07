/**
 * Busca o board no monday e converte em Reports (sem dados pessoais). Só usa `fetch`, então roda igual no Node
 * (scripts/sync-monday.ts, no CI) e no Deno (função `reports` do Supabase). Imports com `.ts` por causa do Deno.
 */
import type { Report } from '../domain/types.ts'
import { BOARD_ID, COL } from './columns.ts'
import { toReport, type RawItem } from './transform.ts'

const ETAPA_CONCLUIDO = 1

interface Pagina { cursor: string | null; items: { id: string; name: string; url: string; column_values: { id: string; text: string | null }[] }[] }

export interface OpcoesBusca {
  /** Inclui os reports concluídos (padrão: só os abertos). */
  todos?: boolean
  fetchFn?: typeof fetch
}

/** Pagina o board pela API GraphQL do monday e devolve os itens brutos (só as colunas de COL). */
export async function buscarItens(token: string, { todos = false, fetchFn = fetch }: OpcoesBusca = {}): Promise<RawItem[]> {
  async function gql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
    const res = await fetchFn('https://api.monday.com/v2', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: token, 'API-Version': '2024-10' },
      body: JSON.stringify({ query, variables }),
    })
    const json = (await res.json()) as { data?: T; errors?: { message: string }[] }
    if (!res.ok || json.errors?.length) throw new Error(`monday API: ${json.errors?.map(e => e.message).join('; ') ?? res.status}`)
    return json.data as T
  }

  const colunas = JSON.stringify(Object.values(COL))
  const campos = `cursor items { id name url column_values(ids: ${colunas}) { id text } }`
  const regras = todos ? '' : `, query_params: { rules: [{ column_id: "${COL.etapa}", compare_value: [${ETAPA_CONCLUIDO}], operator: not_any_of }] }`

  const itens: RawItem[] = []
  const acumular = (p: Pagina) => {
    for (const i of p.items) {
      const columns: Record<string, string | null> = {}
      for (const c of i.column_values) columns[c.id] = c.text
      itens.push({ id: i.id, name: i.name, url: i.url, columns })
    }
  }

  let pagina = (await gql<{ boards: { items_page: Pagina }[] }>(`query { boards(ids: ${BOARD_ID}) { items_page(limit: 500${regras}) { ${campos} } } }`)).boards[0].items_page
  acumular(pagina)
  while (pagina.cursor) {
    pagina = (await gql<{ next_items_page: Pagina }>(`query($c: String!) { next_items_page(limit: 500, cursor: $c) { ${campos} } }`, { c: pagina.cursor })).next_items_page
    acumular(pagina)
  }
  return itens
}

/** Converte itens brutos em Report (sem dados pessoais), tira os concluídos e ordena por id. */
export function paraReports(itens: RawItem[], incluirConcluidos = false): Report[] {
  return itens
    .map(toReport)
    .filter((r): r is Report => r !== null)
    .filter(r => incluirConcluidos || r.etapa !== 'Concluído')
    .sort((a, b) => a.id.localeCompare(b.id))
}
