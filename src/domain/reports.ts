import type { GroupBy, GroupCount, Report, Widget } from './types'

const DIA_MS = 86_400_000

function utcDia(y: number, m: number, d: number): number {
  return Date.UTC(y, m, d)
}

/** Dias corridos entre a Data do Report e hoje. null se não houver data válida; futuro vira 0. */
export function ageInDays(dataReport: string | null, hoje: Date): number | null {
  if (!dataReport) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dataReport)
  if (!m) return null
  const inicio = utcDia(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  if (Number.isNaN(inicio)) return null
  const fim = utcDia(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  return Math.max(0, Math.round((fim - inicio) / DIA_MS))
}

function passa(lista: string[] | undefined, valor: string | null): boolean {
  return !lista || lista.length === 0 || (valor !== null && lista.includes(valor))
}

export function filterReports(reports: Report[], widget: Widget, hoje: Date): Report[] {
  const f = widget.filtros
  return reports.filter(r => {
    if (!passa(f.etapas, r.etapa)) return false
    if (f.excluirEtapas?.includes(r.etapa)) return false
    if (!passa(f.substatus, r.substatus)) return false
    if (!passa(f.tipoRecurso, r.tipoRecurso)) return false
    if (f.responsaveis && f.responsaveis.length > 0 && !r.responsaveis.some(p => f.responsaveis!.includes(p))) return false
    if (widget.slaDias > 0) {
      const idade = ageInDays(r.dataReport, hoje)
      if (idade === null || idade <= widget.slaDias) return false
    }
    return true
  })
}

export function chavesDe(r: Report, por: GroupBy): string[] {
  switch (por) {
    case 'categoria': return [r.categoria || 'Sem categoria']
    case 'etapa': return [r.etapa]
    case 'curso': return [r.curso || 'Sem curso']
    case 'responsavel': return r.responsaveis.length > 0 ? r.responsaveis : ['Sem responsável']
  }
}

export function groupCounts(reports: Report[], agruparPor: GroupBy, empilharPor?: GroupBy): GroupCount[] {
  const mapa = new Map<string, GroupCount>()
  for (const r of reports) {
    for (const chave of chavesDe(r, agruparPor)) {
      let g = mapa.get(chave)
      if (!g) { g = { chave, total: 0, partes: {} }; mapa.set(chave, g) }
      g.total += 1
      if (empilharPor) {
        for (const parte of chavesDe(r, empilharPor)) g.partes[parte] = (g.partes[parte] ?? 0) + 1
      }
    }
  }
  return [...mapa.values()].sort((a, b) => b.total - a.total || a.chave.localeCompare(b.chave, 'pt-BR'))
}
