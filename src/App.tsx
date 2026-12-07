import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BuSelector } from './components/BuSelector'
import { Dashboard } from './components/Dashboard'
import { DrillDown } from './components/DrillDown'
import { Resumo } from './components/Resumo'
import { botao, botaoPrimario, Modal } from './components/ui/modal'
import { WidgetEditor } from './components/WidgetEditor'
import type { DataSource, ReportsResult } from './data/dataSource'
import { SnapshotDataSource } from './data/snapshotDataSource'
import { adicionarWidget, substituirWidget } from './domain/layout'
import { reportsDaFatia } from './domain/slice'
import type { BUConfig, BUFilter, Report, Widget } from './domain/types'
import { cn } from './lib/utils'

interface Props {
  dataSource?: DataSource
  hoje?: Date
}

function formatarData(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })
}

/** Marca do painel: três colunas, a forma do que ele mostra. */
function Marca() {
  return (
    <svg aria-hidden width="40" height="40" viewBox="0 0 40 40" className="shrink-0">
      <rect width="40" height="40" rx="10" fill="var(--accent)" />
      <rect x="9" y="19" width="5.5" height="12" rx="1.5" fill="var(--accent-ink)" opacity="0.7" />
      <rect x="17.25" y="9" width="5.5" height="22" rx="1.5" fill="var(--accent-ink)" />
      <rect x="25.5" y="14" width="5.5" height="17" rx="1.5" fill="var(--accent-ink)" opacity="0.7" />
    </svg>
  )
}

/** Esqueleto no formato da grade enquanto os dados chegam. */
function Carregando() {
  return (
    <div role="status" className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <span className="sr-only">Carregando dados…</span>
      {[0, 1, 2, 3].map(i => (
        <div key={i} aria-hidden className="card h-72 p-5">
          <div className="skeleton h-5 w-1/3 rounded-ctl" />
          <div className="skeleton mt-3 h-3 w-2/3 rounded-ctl" />
          <div className="skeleton mt-8 h-32 w-full rounded-ctl" />
        </div>
      ))}
    </div>
  )
}

export default function App({ dataSource, hoje }: Props) {
  const [padrao] = useState(() => new SnapshotDataSource())
  const ds = dataSource ?? padrao
  const [agoraAuto, setAgoraAuto] = useState(() => new Date())
  const agora = hoje ?? agoraAuto

  const [bu, setBu] = useState<BUFilter>('Sanarflix')
  const [reports, setReports] = useState<Report[] | null>(null)
  const [geradoEm, setGeradoEm] = useState<string | null>(null)
  const [atualizando, setAtualizando] = useState(false)
  const [aviso, setAviso] = useState<{ tom: 'ok' | 'igual' | 'erro'; texto: string } | null>(null)
  const geradoEmRef = useRef<string | null>(null)
  const ultimaChecagem = useRef(Date.now())
  const emAndamento = useRef(false)
  const [erro, setErro] = useState<string | null>(null)
  const [configs, setConfigs] = useState<Partial<Record<BUFilter, BUConfig>>>({})
  const [editor, setEditor] = useState<{ widget: Widget | null } | null>(null)
  const [detalhe, setDetalhe] = useState<{ titulo: string; reports: Report[] } | null>(null)
  const [confirmandoRestaurar, setConfirmandoRestaurar] = useState(false)
  const timers = useRef<Partial<Record<BUFilter, ReturnType<typeof setTimeout>>>>({})

  useEffect(() => {
    let vivo = true
    ds.loadReports().then(
      r => { if (vivo) { setReports(r.reports); setGeradoEm(r.geradoEm); geradoEmRef.current = r.geradoEm; ultimaChecagem.current = Date.now() } },
      e => { if (vivo) setErro(e instanceof Error ? e.message : 'Não foi possível carregar os dados.') },
    )
    return () => { vivo = false }
  }, [ds])

  /**
   * Atualiza os dados. No clique (`manual`) tenta o monday ao vivo; se isso falhar, cai para o arquivo publicado e avisa.
   * A automática (volta à aba, a cada 10 min) só relê o arquivo publicado e só avisa quando algo mudou.
   * Dados mais antigos que os da tela nunca os substituem. Se tudo falhar, ficam os que já estão na tela.
   */
  const atualizar = useCallback(async (manual: boolean) => {
    if (emAndamento.current) return
    emAndamento.current = true
    if (manual) { setAtualizando(true); setAviso(null) }
    try {
      let r: ReportsResult | null = null
      let foiAoVivo = false
      let caiuNoPublicado = false
      if (manual && ds.loadReportsAoVivo) {
        try { r = await ds.loadReportsAoVivo(); foiAoVivo = true } catch { caiuNoPublicado = true }
      }
      r ??= await ds.loadReports()
      ultimaChecagem.current = Date.now()
      if (geradoEmRef.current && r.geradoEm <= geradoEmRef.current) {
        if (manual) setAviso(caiuNoPublicado
          ? { tom: 'erro', texto: 'Não consegui consultar o monday agora. A tela já tem os dados mais recentes que existem.' }
          : { tom: 'igual', texto: 'Já está com os dados mais recentes.' })
      } else {
        geradoEmRef.current = r.geradoEm
        setReports(r.reports); setGeradoEm(r.geradoEm); setAgoraAuto(new Date())
        setAviso(caiuNoPublicado
          ? { tom: 'erro', texto: 'Não consegui consultar o monday agora. Mostrei os dados da última publicação.' }
          : { tom: 'ok', texto: foiAoVivo ? 'Dados atualizados direto do monday.' : 'Dados atualizados.' })
      }
    } catch {
      if (manual) setAviso({ tom: 'erro', texto: 'Não foi possível atualizar agora. Mantive os dados anteriores.' })
    } finally {
      emAndamento.current = false
      if (manual) setAtualizando(false)
    }
  }, [ds])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 5000)
    return () => clearTimeout(t)
  }, [aviso])

  // Atualização automática: ao voltar para a aba (se passaram 5 min) e a cada 10 min com a aba à vista.
  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState === 'visible' && Date.now() - ultimaChecagem.current > 5 * 60_000) void atualizar(false)
    }
    const timer = setInterval(() => { if (document.visibilityState === 'visible') void atualizar(false) }, 10 * 60_000)
    document.addEventListener('visibilitychange', aoVoltar)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', aoVoltar) }
  }, [atualizar])

  useEffect(() => {
    if (configs[bu]) return
    let vivo = true
    ds.loadConfig(bu).then(c => { if (vivo) setConfigs(atual => (atual[bu] ? atual : { ...atual, [bu]: c })) })
    return () => { vivo = false }
  }, [bu, ds, configs])

  const mudarConfig = useCallback((c: BUConfig) => {
    setConfigs(atual => ({ ...atual, [bu]: c }))
    clearTimeout(timers.current[bu])
    timers.current[bu] = setTimeout(() => { void ds.saveConfig(bu, c) }, 300)
  }, [bu, ds])

  const restaurar = useCallback(async () => {
    setConfirmandoRestaurar(false)
    clearTimeout(timers.current[bu])
    const padrao = await ds.resetConfig(bu)
    setConfigs(atual => ({ ...atual, [bu]: padrao }))
  }, [bu, ds])

  const doBu = useMemo(() => (reports ? (bu === 'Todas' ? reports : reports.filter(r => r.bu === bu)) : []), [reports, bu])
  const config = configs[bu]
  const etapas = useMemo(() => [...new Set(doBu.map(r => r.etapa))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [doBu])
  const pessoas = useMemo(() => [...new Set(doBu.flatMap(r => r.responsaveis))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [doBu])

  function abrirFatia(w: Widget, chave: string, parte?: string) {
    setDetalhe({
      titulo: `${w.titulo} · ${chave}${parte ? ` · ${parte}` : ''}`,
      reports: reportsDaFatia(doBu, w, agora, chave, parte),
    })
  }

  function salvarWidget(w: Widget) {
    if (!config) return
    mudarConfig(w.id === '' ? adicionarWidget(config, w) : substituirWidget(config, w))
    setEditor(null)
  }

  const rotuloBu = bu === 'Todas' ? 'Todas as BUs' : bu

  return (
    <div className="min-h-screen">
      <header className="rise-in border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Marca />
            <div>
              <p className="text-xs font-medium text-muted">Report de Plataforma · {rotuloBu}</p>
              <h1 className="text-xl font-semibold leading-tight text-ink">Painel de reports</h1>
            </div>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <BuSelector valor={bu} onChange={setBu} />
            <div className="flex w-full gap-2 sm:w-auto">
              <button type="button" className={cn(botao, 'flex-1 sm:flex-none')} disabled={!config} onClick={() => setConfirmandoRestaurar(true)}>Restaurar</button>
              <button type="button" className={cn(botaoPrimario, 'flex-1 sm:flex-none')} disabled={!config} onClick={() => setEditor({ widget: null })}>
                <span aria-hidden className="text-base leading-none">+</span> Novo gráfico
              </button>
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto grid max-w-[1920px] items-start gap-5 px-4 pb-12 pt-4 sm:px-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[13px] text-muted">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {geradoEm ? <span className="tabular">Dados de {formatarData(geradoEm)}</span> : <span>Dados do board do monday</span>}
              <button
                type="button" className={cn(botao, '!min-h-8 !gap-1.5 !px-3 text-[13px]')}
                disabled={!reports || atualizando} onClick={() => void atualizar(true)}
              >
                <svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={atualizando ? 'animate-spin' : ''}>
                  <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9" /><path d="M13.5 2.5v3h-3" />
                </svg>
                {atualizando ? 'Atualizando…' : 'Atualizar dados'}
              </button>
              <span role="status" aria-live="polite" className={cn(aviso?.tom === 'erro' ? 'text-danger' : aviso?.tom === 'ok' ? 'text-accent' : 'text-muted')}>{aviso?.texto}</span>
            </p>
            <p>Clique em uma coluna para ver as aulas. Arraste um cartão pelo título para mover.</p>
          </div>
          {erro && (
            <p role="alert" className="card border-danger/40 p-4 text-sm text-ink">
              <span className="mr-2 font-semibold text-danger">Erro</span>{erro}
            </p>
          )}
          {!erro && (!reports || !config) && <Carregando />}
          {!erro && reports && config && (
            <Dashboard config={config} reports={doBu} hoje={agora} onConfigChange={mudarConfig} onSelectSlice={abrirFatia} onEditar={w => setEditor({ widget: w })} />
          )}
        </div>
        {!erro && reports && (
          <div className="xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] xl:overflow-auto">
            <Resumo reports={doBu} hoje={agora} onAbrir={(titulo, lista) => setDetalhe({ titulo: `${titulo} · ${rotuloBu}`, reports: lista })} />
          </div>
        )}
      </main>
      <WidgetEditor
        open={editor !== null} widget={editor?.widget ?? null}
        etapasDisponiveis={etapas} responsaveisDisponiveis={pessoas}
        onSave={salvarWidget} onClose={() => setEditor(null)}
      />
      {detalhe && <DrillDown titulo={detalhe.titulo} reports={detalhe.reports} hoje={agora} onClose={() => setDetalhe(null)} />}
      {confirmandoRestaurar && (
        <Modal titulo="Restaurar padrão" onClose={() => setConfirmandoRestaurar(false)} className="max-w-sm">
          <h2 className="mb-2 text-lg font-semibold">Restaurar padrão?</h2>
          <p className="text-sm leading-relaxed text-muted">O layout e os SLAs de {rotuloBu} voltam ao padrão. Gráficos criados por você serão removidos.</p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className={botao} onClick={() => setConfirmandoRestaurar(false)}>Cancelar</button>
            <button type="button" className={botaoPrimario} onClick={() => void restaurar()}>Restaurar</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
