import type { BU, Report } from '../domain/types.ts'
import { COL } from './columns.ts'

export { COL } from './columns.ts'

export interface RawItem {
  id: string
  name: string
  url: string
  columns: Record<string, string | null>
}

const BUS: BU[] = ['Pós', 'Fellow', 'Cetrus', 'Sanarflix']

function texto(item: RawItem, col: string): string {
  return (item.columns[col] ?? '').trim()
}

function opcional(item: RawItem, col: string): string | null {
  return texto(item, col) || null
}

function responsaveis(bruto: string): string[] {
  return bruto
    .split(',')
    .map(s => s.trim())
    .filter(s => s !== '' && (!s.includes('@') || s.toLowerCase().endsWith('@sanar.com')))
}

/** Converte um item do board em Report lendo só as colunas de COL. null se o Núcleo não for uma BU conhecida. */
export function toReport(item: RawItem): Report | null {
  const bu = texto(item, COL.nucleo) as BU
  if (!BUS.includes(bu)) return null
  const original = texto(item, COL.categoria)
  const revisada = texto(item, COL.categoriaRevisada)
  return {
    id: item.id,
    titulo: item.name,
    bu,
    etapa: texto(item, COL.etapa),
    substatus: opcional(item, COL.substatus),
    responsaveis: responsaveis(texto(item, COL.responsavel)),
    dataReport: opcional(item, COL.dataReport),
    dataResolucao: opcional(item, COL.dataResolucao),
    categoria: revisada || original,
    categoriaOriginal: original,
    tipoRetorno: opcional(item, COL.tipoRetorno),
    tipoRecurso: opcional(item, COL.tipoRecurso),
    curso: opcional(item, COL.curso),
    modulo: opcional(item, COL.modulo),
    professor: opcional(item, COL.professor),
    url: item.url,
  }
}
