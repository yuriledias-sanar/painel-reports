/**
 * Uso: MONDAY_API_TOKEN=... npm run sync [-- --todos]
 * Puxa o board pela API GraphQL do monday e grava public/data/reports.json (sem dados pessoais).
 * Por padrão só reports abertos; --todos inclui os concluídos.
 */
import type { RawItem } from '../src/data/transform'
import { BOARD_ID, COL } from '../src/data/columns'
import { gravarSnapshot, resumo } from './lib/gravar'

const token = process.env.MONDAY_API_TOKEN
if (!token) {
  console.error('Defina MONDAY_API_TOKEN (monday > perfil > Desenvolvedores > Token pessoal da API).')
  process.exit(1)
}
const todos = process.argv.includes('--todos')
const colunas = JSON.stringify(Object.values(COL))
const ETAPA_CONCLUIDO = 1

interface Pagina { cursor: string | null; items: { id: string; name: string; url: string; column_values: { id: string; text: string | null }[] }[] }

async function gql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch('https://api.monday.com/v2', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: token!, 'API-Version': '2024-10' },
    body: JSON.stringify({ query, variables }),
  })
  const json = (await res.json()) as { data?: T; errors?: { message: string }[] }
  if (!res.ok || json.errors?.length) throw new Error(`monday API: ${json.errors?.map(e => e.message).join('; ') ?? res.status}`)
  return json.data as T
}

const campos = `cursor items { id name url column_values(ids: ${colunas}) { id text } }`
const regras = todos ? '' : `, query_params: { rules: [{ column_id: "${COL.etapa}", compare_value: [${ETAPA_CONCLUIDO}], operator: not_any_of }] }`

const itens: RawItem[] = []
function acumular(p: Pagina) {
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
const snap = gravarSnapshot(itens, 'API monday (sync)', todos)
console.log(`${itens.length} itens lidos -> ${snap.reports.length} reports gravados`)
console.log(resumo(snap))
