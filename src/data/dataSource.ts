import type { BUConfig, BUFilter, Report } from '../domain/types'

export interface DataSource {
  loadReports(): Promise<Report[]>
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
