import type { Widget } from './types'

/** Texto curto com os filtros do widget, mostrado sob o título (ex.: "Etapa: Backlog · criadas há mais de 7 dias"). */
export function descreverFiltros(w: Widget): string {
  const f = w.filtros
  const partes: string[] = []
  if (f.etapas?.length) partes.push(`${f.etapas.length > 1 ? 'Etapas' : 'Etapa'}: ${f.etapas.join(', ')}`)
  if (f.excluirEtapas?.length) partes.push(`Etapas abertas, exceto ${f.excluirEtapas.join(', ')}`)
  if (f.responsaveis?.length) partes.push(`${f.responsaveis.length > 1 ? 'Responsáveis' : 'Responsável'}: ${f.responsaveis.join(', ')}`)
  if (f.substatus?.length) partes.push(`Substatus: ${f.substatus.join(', ')}`)
  if (f.tipoRecurso?.length) partes.push(`Recurso: ${f.tipoRecurso.join(', ')}`)
  if (partes.length === 0) partes.push('Todos os reports')
  if (w.slaDias > 0) partes.push(`criadas há mais de ${w.slaDias} ${w.slaDias === 1 ? 'dia' : 'dias'}`)
  return partes.join(' · ')
}
