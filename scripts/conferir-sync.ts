/**
 * Roda depois do `npm run sync`, no workflow de publicação: compara o arquivo recém-gravado com o que está
 * no repositório e barra um sync que "deu certo" mas trouxe dados suspeitos (board vazio, filtro errado, token
 * sem acesso). Se barrar, o workflow não publica e o site continua com os dados anteriores.
 *
 * Uso: npx tsx scripts/conferir-sync.ts   (sai com código 1 se reprovar)
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { ARQUIVO_SAIDA } from './lib/gravar'

/** Queda máxima aceita no total de reports entre dois syncs (resolver muita coisa de uma vez é raro). */
export const QUEDA_MAXIMA = 0.5

export interface Resultado { ok: boolean; mensagem: string }

export function conferirSnapshot(anterior: { reports: unknown[] } | null, novo: { reports: unknown[] }): Resultado {
  const n = novo.reports.length
  if (n === 0) return { ok: false, mensagem: 'O sync gravou 0 reports. Confira o token e o board.' }
  const a = anterior?.reports.length ?? 0
  if (a > 0 && n < a * (1 - QUEDA_MAXIMA)) {
    return { ok: false, mensagem: `Queda suspeita: ${a} reports no repositório, ${n} agora (mais de ${QUEDA_MAXIMA * 100}% a menos). Dados não publicados.` }
  }
  return { ok: true, mensagem: a > 0 ? `OK: ${a} -> ${n} reports.` : `OK: ${n} reports.` }
}

function lerAnterior(): { reports: unknown[] } | null {
  try {
    return JSON.parse(execFileSync('git', ['show', `HEAD:${ARQUIVO_SAIDA}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }))
  } catch {
    return null // sem versão anterior no git: nada a comparar
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = conferirSnapshot(lerAnterior(), JSON.parse(readFileSync(ARQUIVO_SAIDA, 'utf8')))
  console.log(r.mensagem)
  process.exit(r.ok ? 0 : 1)
}
