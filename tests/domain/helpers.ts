import type { Report, Widget } from '../../src/domain/types'

export const HOJE = new Date('2026-12-04T12:00:00')

let n = 0
export function mkReport(p: Partial<Report> = {}): Report {
  n += 1
  return {
    id: String(n), titulo: 'Aula', bu: 'Sanarflix', etapa: 'Edição', substatus: null,
    responsaveis: [], dataReport: '2026-11-07', dataResolucao: null,
    categoria: 'Slides', categoriaOriginal: 'Slides', tipoRetorno: null,
    tipoRecurso: 'VIDEO', curso: null, modulo: null, professor: null,
    url: `https://monday.test/${n}`, ...p,
  }
}

export function mkWidget(p: Partial<Widget> = {}): Widget {
  return {
    id: 'w', titulo: 'W', filtros: {}, agruparPor: 'categoria', slaDias: 0,
    layout: { x: 0, y: 0, w: 4, h: 3 }, ...p,
  }
}
