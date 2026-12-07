import { readFileSync } from 'node:fs'
import type { Snapshot } from '../../src/data/dataSource'

const snap: Snapshot = JSON.parse(readFileSync('public/data/reports.json', 'utf8'))
const BUS = ['Pós', 'Fellow', 'Cetrus', 'Sanarflix']
const CHAVES_OK = ['id', 'titulo', 'bu', 'etapa', 'substatus', 'responsaveis', 'dataReport', 'dataResolucao', 'categoria', 'categoriaOriginal', 'tipoRetorno', 'tipoRecurso', 'curso', 'modulo', 'professor', 'url']

test('snapshot tem metadados e reports', () => {
  expect(typeof snap.geradoEm).toBe('string')
  expect(typeof snap.fonte).toBe('string')
  expect(snap.reports.length).toBeGreaterThan(0)
})

test('todo report tem BU válida, só as chaves permitidas e id único', () => {
  for (const r of snap.reports) {
    expect(BUS).toContain(r.bu)
    expect(Object.keys(r).sort()).toEqual([...CHAVES_OK].sort())
  }
  expect(new Set(snap.reports.map(r => r.id)).size).toBe(snap.reports.length)
})

test('sem dados pessoais: nenhum e-mail fora de @sanar.com e nenhum telefone', () => {
  const texto = JSON.stringify(snap.reports)
  const emails = texto.match(/[\w.+-]+@[\w.-]+\.\w+/g) ?? []
  expect(emails.filter(e => !e.toLowerCase().endsWith('@sanar.com'))).toEqual([])
  expect(texto).not.toMatch(/\(\d{2}\)\s?\d{4,5}-\d{4}/)
})

test('só reports abertos (nenhum Concluído)', () => {
  expect(snap.reports.filter(r => r.etapa === 'Concluído')).toEqual([])
})

// Com dados vivos do monday o conteúdo muda a toda hora (um backlog zerado é normal), então aqui só se confere a forma.
test('Sanarflix tem reports e toda etapa tem nome', () => {
  const doBu = snap.reports.filter(r => r.bu === 'Sanarflix')
  expect(doBu.length).toBeGreaterThan(0)
  for (const r of doBu) expect(r.etapa.trim()).not.toBe('')
})
