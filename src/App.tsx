import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BuSelector } from './components/BuSelector'
import { Dashboard } from './components/Dashboard'
import type { DataSource } from './data/dataSource'
import { SnapshotDataSource } from './data/snapshotDataSource'
import type { BUConfig, BUFilter, Report } from './domain/types'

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

  const doBu = useMemo(() => (reports ? (bu === 'Todas' ? reports : reports.filter(r => r.bu === bu)) : []), [reports, bu])
  const config = configs[bu]

  return (
    <main className="mx-auto min-h-screen max-w-[1400px] p-6">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Report de Plataforma · {bu === 'Todas' ? 'Todas as BUs' : bu}</p>
          <h1 className="text-3xl font-semibold text-ink">Painel de reports</h1>
          {geradoEm && <p className="mt-1 text-xs text-muted">Dados de {formatarData(geradoEm)}</p>}
        </div>
        <BuSelector valor={bu} onChange={setBu} />
      </header>
      {erro && <p role="alert" className="rounded-md border border-line bg-surface p-4 text-sm text-ink">{erro}</p>}
      {!erro && (!reports || !config) && <p className="text-sm text-muted">Carregando dados…</p>}
      {!erro && reports && config && (
        <Dashboard config={config} reports={doBu} hoje={agora} onConfigChange={mudarConfig} />
      )}
    </main>
  )
}
