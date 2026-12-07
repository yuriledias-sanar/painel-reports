import type { BUConfig, BUFilter, Report } from '../domain/types'

export interface ReportsResult {
  reports: Report[]
  /** ISO da geração dos dados (ou da leitura, em fontes ao vivo). */
  geradoEm: string
}

export interface DataSource {
  loadReports(): Promise<ReportsResult>
  /** Consulta o monday na hora (função no Supabase). Opcional: sem ela, o botão de atualizar relê só o arquivo publicado. */
  loadReportsAoVivo?(): Promise<ReportsResult>
  /** Nunca lança: devolve a config padrão se não houver nada salvo ou o salvo for inválido. */
  loadConfig(bu: BUFilter): Promise<BUConfig>
  saveConfig(bu: BUFilter, config: BUConfig): Promise<void>
  /** Apaga a config salva e devolve a padrão. */
  resetConfig(bu: BUFilter): Promise<BUConfig>
}

export interface Snapshot {
  geradoEm: string
  fonte: string
  reports: Report[]
}
