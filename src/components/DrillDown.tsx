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
      <div className="mb-3 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">{titulo}</h2>
          <p className="text-sm text-muted">{reports.length} {reports.length === 1 ? 'aula' : 'aulas'}</p>
        </div>
        <button type="button" className={botao} onClick={onClose}>Fechar</button>
      </div>
      {linhas.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">Nenhuma aula nesse critério.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="text-[13px] font-medium text-muted">
            <tr>
              <th className="py-1 pr-3">Título</th><th className="pr-3">Curso</th><th className="pr-3">Responsável</th>
              <th className="pr-3">Data</th><th className="pr-3">Dias</th><th><span className="sr-only">Link</span></th>
            </tr>
          </thead>
          <tbody>
            {linhas.map(({ r, idade }) => (
              <tr key={r.id} className="border-t border-line align-top">
                <td className="py-1.5 pr-3">{r.titulo}</td>
                <td className="pr-3">{r.curso ?? '—'}</td>
                <td className="pr-3">{r.responsaveis.length ? r.responsaveis.join(', ') : '—'}</td>
                <td className="pr-3">{formatarData(r.dataReport)}</td>
                <td className="pr-3">{idade ?? '—'}</td>
                <td>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-accent underline">Abrir no monday</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Modal>
  )
}
