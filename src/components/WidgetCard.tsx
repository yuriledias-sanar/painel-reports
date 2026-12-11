import { useEffect, useMemo, useState } from 'react'
import { descreverFiltros } from '../domain/describe'
import { chavesDe, filterReports, groupCounts } from '../domain/reports'
import type { Report, Widget } from '../domain/types'
import { cn } from '../lib/utils'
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
        className={cn(
          'grid h-8 w-8 place-items-center rounded-ctl text-muted transition-colors hover:bg-surface-2 hover:text-ink',
          aberto && 'bg-surface-2 text-ink',
        )}
      >
        <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <circle cx="3" cy="8" r="1.4" /><circle cx="8" cy="8" r="1.4" /><circle cx="13" cy="8" r="1.4" />
        </svg>
      </button>
      {aberto && (
        <ul role="menu" className="pop-in absolute right-0 z-20 mt-1 w-40 rounded-menu border border-line bg-surface p-1 text-sm shadow-pop">
          {acoes.map(a => (
            <li key={a.rotulo} role="none">
              <button
                type="button" role="menuitem"
                className={cn(
                  'flex min-h-9 w-full items-center rounded-ctl px-3 text-left transition-colors hover:bg-surface-2',
                  a.rotulo === 'Excluir' && 'text-danger',
                )}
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
  const filtradosBase = useMemo(() => filterReports(reports, widget, hoje), [reports, widget, hoje])
  const gruposBase = useMemo(() => groupCounts(filtradosBase, widget.agruparPor, widget.empilharPor), [filtradosBase, widget.agruparPor, widget.empilharPor])

  // Filtro rápido e temporário: barras tiradas da amostra com um clique no nome. Não é salvo (some ao recarregar).
  const [ocultas, setOcultas] = useState<string[]>([])
  useEffect(() => { setOcultas([]) }, [widget.agruparPor])
  // Só vale o que ainda existe no gráfico (os dados podem mudar ao atualizar).
  const ocultasAtivas = useMemo(() => ocultas.filter(c => gruposBase.some(g => g.chave === c)), [ocultas, gruposBase])
  const filtrados = useMemo(
    () => (ocultasAtivas.length === 0 ? filtradosBase : filtradosBase.filter(r => chavesDe(r, widget.agruparPor).some(k => !ocultasAtivas.includes(k)))),
    [filtradosBase, ocultasAtivas, widget.agruparPor],
  )
  const grupos = useMemo(
    () => (ocultasAtivas.length === 0 ? gruposBase : groupCounts(filtrados, widget.agruparPor, widget.empilharPor).filter(g => !ocultasAtivas.includes(g.chave))),
    [gruposBase, filtrados, ocultasAtivas, widget.agruparPor, widget.empilharPor],
  )
  const ocultar = (chave: string) => setOcultas(o => (o.includes(chave) ? o : [...o, chave]))
  const mostrar = (chave: string) => setOcultas(o => o.filter(c => c !== chave))
  const descricao = descreverFiltros(widget)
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
    <section aria-label={widget.titulo} className="card flex h-full flex-col p-4 sm:p-5">
      <header className="flex items-start gap-2">
        <div className="widget-drag-handle min-w-0 flex-1 cursor-grab active:cursor-grabbing">
          <h2 className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink [overflow-wrap:anywhere]" title={widget.titulo}>{widget.titulo}</h2>
          <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-muted" title={descricao}>{descricao}</p>
        </div>
        {acoes.length > 0 && <div className="-mr-1.5 -mt-1 shrink-0"><MenuDoCartao titulo={widget.titulo} acoes={acoes} /></div>}
      </header>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="flex items-baseline gap-2">
          <strong data-testid="contagem" className="text-[40px] font-semibold leading-none tracking-tight text-accent">{filtrados.length}</strong>
          <span className="text-sm text-muted">{filtrados.length === 1 ? 'aula' : 'aulas'}</span>
        </div>
        <label className="flex items-center gap-2 text-[13px] text-muted">
          há mais de
          <input
            type="text" inputMode="numeric" value={texto} aria-label="Há mais de (dias)"
            onChange={e => digitar(e.target.value)}
            onBlur={() => setTexto(String(widget.slaDias))}
            className="field tabular !min-h-8 !w-14 !px-2 text-center font-medium"
          />
          dias
        </label>
      </div>
      {ocultasAtivas.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px]" aria-label="Ocultos da amostra">
          <span className="text-muted">Ocultos:</span>
          {ocultasAtivas.map(c => (
            <button
              key={c} type="button" onClick={() => mostrar(c)} aria-label={`Mostrar ${c} de novo`} title="Clique para mostrar de novo"
              className="inline-flex max-w-[12rem] items-center gap-1 rounded-full bg-surface-2 px-2.5 py-0.5 text-ink transition-colors hover:bg-line"
            >
              <span className="truncate">{c}</span><span aria-hidden className="text-muted">×</span>
            </button>
          ))}
          {ocultasAtivas.length > 1 && (
            <button type="button" onClick={() => setOcultas([])} className="px-1 text-accent underline-offset-2 hover:underline">Mostrar tudo</button>
          )}
        </div>
      )}
      {filtrados.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6 text-center">
          <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-accent-soft text-accent">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9.5l3.2 3.2L14 5.8" /></svg>
          </span>
          <p className="text-sm text-muted">{ocultasAtivas.length > 0 ? 'Tudo foi ocultado da amostra.' : 'Nenhuma aula nesse critério.'}</p>
        </div>
      ) : (
        <WidgetChart grupos={grupos} agruparPor={widget.agruparPor} empilharPor={widget.empilharPor} titulo={widget.titulo} onSelect={onSelectSlice} onOcultar={ocultar} />
      )}
    </section>
  )
}
