import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { toReport, type RawItem } from '../../src/data/transform'
import type { Snapshot } from '../../src/data/dataSource'

export const ARQUIVO_SAIDA = 'public/data/reports.json'

/** Converte itens brutos em Report (sem dados pessoais), filtra concluídos e grava o snapshot. */
export function gravarSnapshot(itens: RawItem[], fonte: string, incluirConcluidos = false, saida = ARQUIVO_SAIDA): Snapshot {
  const reports = itens
    .map(toReport)
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .filter(r => incluirConcluidos || r.etapa !== 'Concluído')
    .sort((a, b) => a.id.localeCompare(b.id))
  const snap: Snapshot = { geradoEm: new Date().toISOString(), fonte, reports }
  mkdirSync(dirname(saida), { recursive: true })
  writeFileSync(saida, JSON.stringify(snap))
  return snap
}

export function resumo(snap: Snapshot): string {
  const cont = new Map<string, number>()
  for (const r of snap.reports) cont.set(`${r.bu} / ${r.etapa}`, (cont.get(`${r.bu} / ${r.etapa}`) ?? 0) + 1)
  return [...cont.entries()].sort().map(([k, v]) => `${k}: ${v}`).join('\n') + `\nTotal: ${snap.reports.length}`
}
