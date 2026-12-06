import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BuSelector } from './components/BuSelector'
import { Dashboard } from './components/Dashboard'
import { DrillDown } from './components/DrillDown'
import { botao, botaoPrimario, Modal } from './components/ui/modal'
import { WidgetEditor } from './components/WidgetEditor'
import type { DataSource } from './data/dataSource'
import { SnapshotDataSource } from './data/snapshotDataSource'
import { adicionarWidget, substituirWidget } from './domain/layout'
import { reportsDaFatia } from './domain/slice'
import type { BUConfig, BUFilter, Report, Widget } from './domain/types'

interface Props {
  dataSource?: DataSource
  hoje?: Date
}

function formatarData(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })
}

export default function App({ dataSource, hoje }: Props) {
  const [padrao] = useState(() => new SnapshotDataSource())
  const ds = dataSource ?? padrao
  const agora = useMemo(() => hoje ?? new Date(), [hoje])

  const [bu, setBu] = useState<BUFilter>('Sanarflix')
  const [reports, setReports] = useState<Report[] | null>(null)
  const [geradoEm, setGeradoEm] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [configs, setConfigs] = useState<Partial<Record<BUFilter, BUConfig>>>({})
  const [editor, setEditor] = useState<{ widget: Widget | null } | null>(null)
  const [detalhe, setDetalhe] = useState<{ titulo: string; reports: Report[] } | null>(null)
  const [confirmandoRestaurar, setConfirmandoRestaurar] = useState(false)
  const timers = useRef<Partial<Record<BUFilter, ReturnType<typeof setTimeout>>>>({})

  useEffect(() => {
    let vivo = true
    ds.loadReports().then(
      r => { if (vivo) { setReports(r.reports); setGeradoEm(r.geradoEm) } },
      e => { if (vivo) setErro(e instanceof Error ? e.message : 'Não foi possível carregar os dados.') },
    )
    return () => { vivo = false }
  }, [ds])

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

  return (
    <main className="mx-auto min-h-screen max-w-[1400px] p-6">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Report de Plataforma · {bu === 'Todas' ? 'Todas as BUs' : bu}</p>
          <h1 className="text-3xl font-semibold text-ink">Painel de reports</h1>
          {geradoEm && <p className="mt-1 text-xs text-muted">Dados de {formatarData(geradoEm)}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BuSelector valor={bu} onChange={setBu} />
          <button type="button" className={botao} disabled={!config} onClick={() => setConfirmandoRestaurar(true)}>Restaurar</button>
          <button type="button" className={botaoPrimario} disabled={!config} onClick={() => setEditor({ widget: null })}>+ Novo gráfico</button>
        </div>
      </header>
      {erro && <p role="alert" className="rounded-md border border-line bg-surface p-4 text-sm text-ink">{erro}</p>}
      {!erro && (!reports || !config) && <p className="text-sm text-muted">Carregando dados…</p>}
      {!erro && reports && config && (
        <Dashboard config={config} reports={doBu} hoje={agora} onConfigChange={mudarConfig} onSelectSlice={abrirFatia} onEditar={w => setEditor({ widget: w })} />
      )}
      <WidgetEditor
        open={editor !== null} widget={editor?.widget ?? null}
        etapasDisponiveis={etapas} responsaveisDisponiveis={pessoas}
        onSave={salvarWidget} onClose={() => setEditor(null)}
      />
      {detalhe && <DrillDown titulo={detalhe.titulo} reports={detalhe.reports} hoje={agora} onClose={() => setDetalhe(null)} />}
      {confirmandoRestaurar && (
        <Modal titulo="Restaurar padrão" onClose={() => setConfirmandoRestaurar(false)} className="max-w-sm">
          <h2 className="mb-2 text-lg font-semibold">Restaurar padrão?</h2>
          <p className="text-sm text-muted">O layout e os SLAs de {bu === 'Todas' ? 'Todas as BUs' : bu} voltam ao padrão. Gráficos criados por você serão removidos.</p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className={botao} onClick={() => setConfirmandoRestaurar(false)}>Cancelar</button>
            <button type="button" className={botaoPrimario} onClick={() => void restaurar()}>Restaurar</button>
          </div>
        </Modal>
      )}
    </main>
  )
}
