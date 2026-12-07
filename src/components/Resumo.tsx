import { useMemo } from 'react'
import { ageInDays } from '../domain/reports'
import type { Report } from '../domain/types'
import { chaveVisual, corDaCategoria, ordenarVisuais } from '../lib/palette'

interface Props {
  reports: Report[]
  hoje: Date
  /** Abre a lista de reports de uma fatia (a mesma janela do clique numa coluna). */
  onAbrir: (titulo: string, reports: Report[]) => void
}

interface Linha { chave: string; total: number }

function contar(reports: Report[], chaveDe: (r: Report) => string, ordem?: (chaves: string[]) => string[]): Linha[] {
  const mapa = new Map<string, number>()
  for (const r of reports) mapa.set(chaveDe(r), (mapa.get(chaveDe(r)) ?? 0) + 1)
  const linhas = [...mapa].map(([chave, total]) => ({ chave, total }))
  if (!ordem) return linhas.sort((a, b) => b.total - a.total || a.chave.localeCompare(b.chave, 'pt-BR'))
  const rank = ordem(linhas.map(l => l.chave))
  return linhas.sort((a, b) => rank.indexOf(a.chave) - rank.indexOf(b.chave))
}

function Numero({ valor, unidade, legenda }: { valor: number | null; unidade?: string; legenda: string }) {
  return (
    <div className="p-3 [&:nth-child(-n+2)]:border-b [&:nth-child(odd)]:border-r border-line">
      <p className="tabular text-[26px] font-semibold leading-none tracking-tight text-accent">
        {valor ?? '—'}{valor !== null && unidade && <span className="ml-1 text-[13px] font-medium text-muted">{unidade}</span>}
      </p>
      <p className="caption mt-1.5">{legenda}</p>
    </div>
  )
}

function Lista({ titulo, linhas, cor, onAbrir }: { titulo: string; linhas: Linha[]; cor: (chave: string) => string; onAbrir: (chave: string) => void }) {
  const maior = Math.max(1, ...linhas.map(l => l.total))
  return (
    <div>
      <p className="caption mb-1.5">{titulo}</p>
      <ul>
        {linhas.map(l => (
          <li key={l.chave}>
            <button
              type="button" onClick={() => onAbrir(l.chave)} aria-label={`${titulo}: ${l.chave}, ${l.total}`}
              className="group block w-full rounded-ctl px-2 py-1.5 text-left transition-colors hover:bg-surface-2"
            >
              <span className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="truncate text-ink">{l.chave}</span>
                <span className="badge tabular shrink-0">{l.total}</span>
              </span>
              <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-surface-2 group-hover:bg-line">
                <span className="block h-full rounded-full" style={{ width: `${(l.total / maior) * 100}%`, background: cor(l.chave) }} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Painel lateral: números-chave da BU e quebra por etapa e por categoria. Só usa os reports em aberto que já estão na tela. */
export function Resumo({ reports, hoje, onAbrir }: Props) {
  const { maisAntigo, media, etapas, categorias } = useMemo(() => {
    const idades = reports.map(r => ageInDays(r.dataReport, hoje)).filter((i): i is number => i !== null)
    return {
      maisAntigo: idades.length ? Math.max(...idades) : null,
      media: idades.length ? Math.round(idades.reduce((a, b) => a + b, 0) / idades.length) : null,
      etapas: contar(reports, r => r.etapa),
      categorias: contar(reports, r => chaveVisual(r.categoria || 'Sem categoria'), ordenarVisuais),
    }
  }, [reports, hoje])

  return (
    <aside aria-label="Resumo da BU" className="card space-y-5 p-4">
      <div className="grid grid-cols-2 overflow-hidden rounded-menu border border-line">
        <Numero valor={reports.length} legenda="Em aberto" />
        <Numero valor={etapas.length} legenda="Etapas" />
        <Numero valor={maisAntigo} unidade="dias" legenda="Mais antigo" />
        <Numero valor={media} unidade="dias" legenda="Idade média" />
      </div>
      {reports.length === 0 ? (
        <p className="text-[13px] text-muted">Nenhum report em aberto nesta BU.</p>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 md:gap-8 xl:grid-cols-1 xl:gap-5">
          <Lista
            titulo="Por etapa" linhas={etapas} cor={() => 'var(--accent)'}
            onAbrir={chave => onAbrir(`Etapa · ${chave}`, reports.filter(r => r.etapa === chave))}
          />
          <Lista
            titulo="Por categoria" linhas={categorias} cor={corDaCategoria}
            onAbrir={chave => onAbrir(`Categoria · ${chave}`, reports.filter(r => chaveVisual(r.categoria || 'Sem categoria') === chave))}
          />
        </div>
      )}
    </aside>
  )
}
