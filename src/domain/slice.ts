import { chaveVisual } from '../lib/palette'
import { chavesDe, filterReports } from './reports'
import type { Report, Widget } from './types'

/** Reports de uma barra (chave) ou de um segmento da pilha (parte) de um widget, já com filtros e SLA aplicados. */
export function reportsDaFatia(reports: Report[], widget: Widget, hoje: Date, chave: string, parte?: string): Report[] {
  const { agruparPor, empilharPor } = widget
  return filterReports(reports, widget, hoje).filter(r => {
    if (!chavesDe(r, agruparPor).includes(chave)) return false
    if (parte === undefined || !empilharPor) return true
    return chavesDe(r, empilharPor).some(k => (empilharPor === 'categoria' ? chaveVisual(k) : k) === parte)
  })
}
