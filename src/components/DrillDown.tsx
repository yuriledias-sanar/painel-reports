import { ageInDays } from '../domain/reports'
import type { Report } from '../domain/types'
import { botao, Modal } from './ui/modal'

interface Props {
  reports: Report[]
  hoje: Date
  titulo: string
  onClose: () => void
}

function formatarData(iso: string | null): string {
  if (!iso) return '—'
  const [a, m, d] = iso.split('-')
  return d && m && a ? `${d}/${m}/${a}` : iso
}

export function DrillDown({ reports, hoje, titulo, onClose }: Props) {
  const linhas = reports
    .map(r => ({ r, idade: ageInDays(r.dataReport, hoje) }))
    .sort((a, b) => (a.idade === null ? 1 : 0) - (b.idade === null ? 1 : 0) || (b.idade ?? 0) - (a.idade ?? 0))

  return (
    <Modal titulo={titulo} onClose={onClose} className="max-w-5xl">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold leading-snug [overflow-wrap:anywhere]">{titulo}</h2>
          <p className="tabular mt-0.5 text-sm text-muted">{reports.length} {reports.length === 1 ? 'aula' : 'aulas'}</p>
        </div>
        <button type="button" className={botao} onClick={onClose}>Fechar</button>
      </div>
      {linhas.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">Nenhuma aula nesse critério.</p>
      ) : (
        <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="text-[13px] font-medium text-muted">
              <tr className="border-b border-line-strong">
                <th className="py-2 pr-4 font-medium">Título</th><th className="pr-4 font-medium">Curso</th><th className="pr-4 font-medium">Responsável</th>
                <th className="pr-4 font-medium">Data</th><th className="pr-4 text-right font-medium">Dias</th><th><span className="sr-only">Link</span></th>
              </tr>
            </thead>
            <tbody>
              {linhas.map(({ r, idade }) => (
                <tr key={r.id} className="border-b border-line align-top transition-colors last:border-0 hover:bg-surface-2">
                  <td className="py-2.5 pr-4 font-medium text-ink">{r.titulo}</td>
                  <td className="pr-4 py-2.5 text-muted">{r.curso ?? '—'}</td>
                  <td className="pr-4 py-2.5 text-muted">{r.responsaveis.length ? r.responsaveis.join(', ') : '—'}</td>
                  <td className="tabular pr-4 py-2.5 text-muted">{formatarData(r.dataReport)}</td>
                  <td className="tabular pr-4 py-2.5 text-right font-medium text-ink">{idade ?? '—'}</td>
                  <td className="whitespace-nowrap py-2.5 text-right">
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className="link text-accent">Abrir no monday</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  )
}
