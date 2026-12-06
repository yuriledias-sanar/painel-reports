export type BU = 'Pós' | 'Fellow' | 'Cetrus' | 'Sanarflix'
export type BUFilter = BU | 'Todas'
export type GroupBy = 'categoria' | 'etapa' | 'responsavel' | 'curso'

export interface Report {
  id: string
  titulo: string
  bu: BU
  etapa: string
  substatus: string | null
  responsaveis: string[]
  dataReport: string | null // 'YYYY-MM-DD'
  dataResolucao: string | null
  categoria: string // efetiva: Categoria Revisada, ou a original se vazia
  categoriaOriginal: string
  tipoRetorno: string | null
  tipoRecurso: string | null
  curso: string | null
  modulo: string | null
  professor: string | null
  url: string // link do item no monday
}

export interface WidgetFilters {
  etapas?: string[]
  excluirEtapas?: string[]
  substatus?: string[]
  responsaveis?: string[]
  tipoRecurso?: string[]
}

export interface Widget {
  id: string
  titulo: string
  filtros: WidgetFilters
  agruparPor: GroupBy
  empilharPor?: GroupBy
  slaDias: number
  layout: { x: number; y: number; w: number; h: number }
}

export interface BUConfig {
  versao: 1
  widgets: Widget[]
}

export interface GroupCount {
  chave: string
  total: number
  partes: Record<string, number>
}
