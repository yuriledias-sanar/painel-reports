/**
 * Uso: MONDAY_API_TOKEN=... npm run sync [-- --todos]
 * Puxa o board pela API GraphQL do monday e grava public/data/reports.json (sem dados pessoais).
 * Por padrão só reports abertos; --todos inclui os concluídos.
 */
import { buscarItens } from '../src/data/mondayApi.ts'
import { gravarSnapshot, resumo } from './lib/gravar'

const token = process.env.MONDAY_API_TOKEN
if (!token) {
  console.error('Defina MONDAY_API_TOKEN (monday > perfil > Desenvolvedores > Token pessoal da API).')
  process.exit(1)
}
const todos = process.argv.includes('--todos')

const itens = await buscarItens(token, { todos })
const snap = gravarSnapshot(itens, 'API monday (sync)', todos)
console.log(`${itens.length} itens lidos -> ${snap.reports.length} reports gravados`)
console.log(resumo(snap))
