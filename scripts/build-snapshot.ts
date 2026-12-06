/**
 * Uso: npm run snapshot -- <pasta-ou-arquivos.json...>
 * Lê páginas no formato devolvido pelo conector do monday (items[].column_values como dicionário por id)
 * e grava public/data/reports.json (sem dados pessoais).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { RawItem } from '../src/data/transform'
import { gravarSnapshot, resumo } from './lib/gravar'
import { BOARD_ID } from '../src/data/columns'

interface ItemConector { id: string; name: string; url?: string; column_values: Record<string, unknown> }

function arquivos(args: string[]): string[] {
  return args.flatMap(a => (statSync(a).isDirectory() ? readdirSync(a).filter(f => f.endsWith('.json')).sort().map(f => join(a, f)) : [a]))
}

function paraRaw(i: ItemConector): RawItem {
  const columns: Record<string, string | null> = {}
  for (const [k, v] of Object.entries(i.column_values ?? {})) columns[k] = v == null ? null : String(v)
  const url = i.url ?? `https://operaes-audiovisuais---sanar.monday.com/boards/${BOARD_ID}/pulses/${i.id}`
  return { id: String(i.id), name: i.name, url, columns }
}

const args = process.argv.slice(2)
if (args.length === 0) {
  console.error('Uso: npm run snapshot -- <pasta ou arquivos .json do conector>')
  process.exit(1)
}
const itens: RawItem[] = []
for (const f of arquivos(args)) {
  const pagina = JSON.parse(readFileSync(f, 'utf8')) as { items: ItemConector[] }
  itens.push(...pagina.items.map(paraRaw))
}
const snap = gravarSnapshot(itens, 'conector monday (snapshot)')
console.log(`${itens.length} itens lidos -> ${snap.reports.length} reports gravados`)
console.log(resumo(snap))
