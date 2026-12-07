import { useEffect, useMemo, useState } from 'react'
import { descreverFiltros } from '../domain/describe'
import { filterReports, groupCounts } from '../domain/reports'
import type { Report, Widget } from '../domain/types'
import { WidgetChart } from './WidgetChart'

interface Props {
  widget: Widget
  reports: Report[]
  hoje: Date
  onChange: (w: Widget) => void
  onSelectSlice?: (chave: string, parte?: string) => void
  onEditar?: () => void
  onDuplicar?: () => void
  onExcluir?: () => void
}

function MenuDoCartao({ titulo, acoes }: { titulo: string; acoes: { rotulo: string; fazer: () => void }[] }) {
  const [aberto, setAberto] = useState(false)
  useEffect(() => {
    if (!aberto) return
    const fechar = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false) }
    document.addEventListener('keydown', fechar)
    return () => document.removeEventListener('keydown', fechar)
  }, [aberto])
  return (
    <div className="relative">
      <button
        type="button" aria-label={`Ações de ${titulo}`} aria-haspopup="menu" aria-expanded={aberto}
        onClick={() => setAberto(v => !v)} onBlur={e => { if (!e.currentTarget.parentElement?.contains(e.relatedTarget)) setAberto(false) }}
        className="rounded px-1.5 text-lg leading-none text-muted hover:bg-page hover:text-ink"
      >
        ⋯
      </button>
      {aberto && (
        <ul role="menu" className="absolute right-0 z-20 mt-1 w-32 rounded-md border border-line bg-surface py-1 text-sm shadow-lg">
          {acoes.map(a => (
            <li key={a.rotulo} role="none">
              <button
                type="button" role="menuitem" className="block w-full px-3 py-1.5 text-left hover:bg-page"
                onClick={() => { setAberto(false); a.fazer() }}
              >
                {a.rotulo}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Converte o texto digitado em dias inteiros ≥ 0; null se não for número válido. */
function lerDias(texto: string): number | null {
  const t = texto.trim()
  return /^\d+(\.\d*)?$/.test(t) ? Math.floor(Number(t)) : null
}

export function WidgetCard({ widget, reports, hoje, onChange, onSelectSlice, onEditar, onDuplicar, onExcluir }: Props) {
  const filtrados = useMemo(() => filterReports(reports, widget, hoje), [reports, widget, hoje])
  const grupos = useMemo(() => groupCounts(filtrados, widget.agruparPor, widget.empilharPor), [filtrados, widget.agruparPor, widget.empilharPor])
  const [texto, setTexto] = useState(String(widget.slaDias))

  // Se o SLA mudar por fora (restaurar, trocar de BU), o campo acompanha.
  useEffect(() => {
    setTexto(atual => (lerDias(atual) === widget.slaDias ? atual : String(widget.slaDias)))
  }, [widget.slaDias])

  function digitar(valor: string) {
    setTexto(valor)
    const dias = lerDias(valor)
    if (dias !== null && dias !== widget.slaDias) onChange({ ...widget, slaDias: dias })
  }

  const acoes = [
    onEditar && { rotulo: 'Editar', fazer: onEditar },
    onDuplicar && { rotulo: 'Duplicar', fazer: onDuplicar },
    onExcluir && { rotulo: 'Excluir', fazer: onExcluir },
  ].filter((a): a is { rotulo: string; fazer: () => void } => Boolean(a))

  return (
    <section aria-label={widget.titulo} className="flex h-full flex-col rounded-lg border border-line bg-surface p-4 shadow-sm">
      <header className="flex items-start justify-between gap-3">
        <div className="widget-drag-handle min-w-0 cursor-grab">
          <h2 className="truncate text-lg font-semibold text-ink" title={widget.titulo}>{widget.titulo}</h2>
          <p className="text-[13px] leading-snug text-muted">{descreverFiltros(widget)}</p>
        </div>
        <div className="flex shrink-0 items-start gap-3">
          <label className="flex flex-col text-xs text-muted">
            Há mais de (dias)
            <input
              type="text" inputMode="numeric" value={texto} aria-label="Há mais de (dias)"
              onChange={e => digitar(e.target.value)}
              onBlur={() => setTexto(String(widget.slaDias))}
              className="mt-0.5 w-20 rounded border border-line bg-page px-2 py-1 text-sm text-ink"
            />
          </label>
          <div className="text-right">
            <strong data-testid="contagem" className="block text-4xl font-semibold leading-none text-accent">{filtrados.length}</strong>
            <span className="text-xs text-muted">{filtrados.length === 1 ? 'aula' : 'aulas'}</span>
          </div>
          {acoes.length > 0 && <MenuDoCartao titulo={widget.titulo} acoes={acoes} />}
        </div>
      </header>
      {filtrados.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-6 text-sm text-muted">Nenhuma aula nesse critério.</div>
      ) : (
        <WidgetChart grupos={grupos} agruparPor={widget.agruparPor} empilharPor={widget.empilharPor} titulo={widget.titulo} onSelect={onSelectSlice} />
      )}
      <footer className="mt-2 text-xs text-muted">Clique em uma coluna para ver as aulas.</footer>
    </section>
  )
}
