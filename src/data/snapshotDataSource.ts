import { defaultConfig } from '../domain/defaults'
import type { BUConfig, BUFilter, Widget } from '../domain/types'
import type { DataSource, ReportsResult, Snapshot } from './dataSource'

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** Função pública `reports` do Supabase (projeto painel-reports): consulta o monday na hora. Ver supabase/functions/reports. */
export const URL_AO_VIVO = 'https://nosrqclwqtarqorbqzlk.supabase.co/functions/v1/reports'

export interface SnapshotOptions {
  url?: string
  /** Endereço da consulta ao vivo; '' desliga. */
  urlAoVivo?: string
  storage?: StorageLike
  fetchFn?: typeof fetch
}

const GROUP_BYS = ['categoria', 'etapa', 'responsavel', 'curso']
const chave = (bu: BUFilter) => `painel-reports:config:v1:${bu}`

function num(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v)
}

function widgetValido(w: unknown): w is Widget {
  if (typeof w !== 'object' || w === null) return false
  const x = w as Record<string, unknown>
  const l = x.layout as Record<string, unknown> | undefined
  return (
    typeof x.id === 'string' && typeof x.titulo === 'string' &&
    typeof x.filtros === 'object' && x.filtros !== null &&
    typeof x.agruparPor === 'string' && GROUP_BYS.includes(x.agruparPor) &&
    (x.empilharPor === undefined || (typeof x.empilharPor === 'string' && GROUP_BYS.includes(x.empilharPor))) &&
    num(x.slaDias) && x.slaDias >= 0 &&
    typeof l === 'object' && l !== null && num(l.x) && num(l.y) && num(l.w) && num(l.h)
  )
}

function configValida(c: unknown): c is BUConfig {
  if (typeof c !== 'object' || c === null) return false
  const x = c as Record<string, unknown>
  return x.versao === 1 && Array.isArray(x.widgets) && x.widgets.every(widgetValido)
}

function storagePadrao(): StorageLike | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

export class SnapshotDataSource implements DataSource {
  private readonly url: string
  private readonly urlAoVivo: string
  private readonly storage: StorageLike | undefined
  private readonly fetchFn: typeof fetch

  constructor(opts: SnapshotOptions = {}) {
    this.url = opts.url ?? `${import.meta.env.BASE_URL}data/reports.json`
    this.urlAoVivo = opts.urlAoVivo ?? (import.meta.env.VITE_URL_AO_VIVO as string | undefined) ?? URL_AO_VIVO
    this.storage = opts.storage ?? storagePadrao()
    this.fetchFn = opts.fetchFn ?? ((...a) => globalThis.fetch(...a))
  }

  async loadReports(): Promise<ReportsResult> {
    // 'no-cache': o navegador pergunta ao servidor se mudou (304 se não), em vez de usar a cópia de até 10 min do GitHub Pages.
    const res = await this.fetchFn(this.url, { cache: 'no-cache' })
    if (!res.ok) throw new Error(`Não foi possível carregar os dados (${res.status}).`)
    const snap = (await res.json()) as Snapshot
    return { reports: snap.reports, geradoEm: snap.geradoEm }
  }

  /** Consulta o monday na hora. Lança se a função estiver fora do ar ou sem token: quem chama decide o que fazer. */
  async loadReportsAoVivo(): Promise<ReportsResult> {
    if (!this.urlAoVivo) throw new Error('Consulta ao vivo desligada.')
    const res = await this.fetchFn(this.urlAoVivo, { cache: 'no-store' })
    if (!res.ok) throw new Error(`Consulta ao vivo falhou (${res.status}).`)
    const snap = (await res.json()) as Snapshot
    if (!Array.isArray(snap.reports) || typeof snap.geradoEm !== 'string') throw new Error('Resposta inesperada da consulta ao vivo.')
    return { reports: snap.reports, geradoEm: snap.geradoEm }
  }

  async loadConfig(bu: BUFilter): Promise<BUConfig> {
    try {
      const bruto = this.storage?.getItem(chave(bu))
      if (bruto) {
        const c: unknown = JSON.parse(bruto)
        if (configValida(c)) return c
      }
    } catch {
      /* armazenamento indisponível ou conteúdo corrompido: usa o padrão */
    }
    return defaultConfig(bu)
  }

  async saveConfig(bu: BUFilter, config: BUConfig): Promise<void> {
    try {
      this.storage?.setItem(chave(bu), JSON.stringify(config))
    } catch {
      /* sem armazenamento: a config vale só nesta sessão */
    }
  }

  async resetConfig(bu: BUFilter): Promise<BUConfig> {
    try {
      this.storage?.removeItem(chave(bu))
    } catch {
      /* ignorado */
    }
    return defaultConfig(bu)
  }
}
