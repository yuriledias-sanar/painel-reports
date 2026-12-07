import { conferirSnapshot } from '../../scripts/conferir-sync'

const com = (n: number) => ({ reports: Array.from({ length: n }, (_, i) => ({ id: String(i) })) })

test('aprova um sync parecido com o anterior, maior ou menor', () => {
  expect(conferirSnapshot(com(100), com(100)).ok).toBe(true)
  expect(conferirSnapshot(com(100), com(160)).ok).toBe(true)
  expect(conferirSnapshot(com(100), com(60)).ok).toBe(true) // 40% a menos ainda é plausível
})

test('reprova board vazio', () => {
  const r = conferirSnapshot(com(100), com(0))
  expect(r.ok).toBe(false)
  expect(r.mensagem).toMatch(/0 reports/)
})

test('reprova queda de mais da metade', () => {
  const r = conferirSnapshot(com(100), com(49))
  expect(r.ok).toBe(false)
  expect(r.mensagem).toMatch(/100.*49/)
})

test('sem versão anterior no git, basta ter reports', () => {
  expect(conferirSnapshot(null, com(5)).ok).toBe(true)
  expect(conferirSnapshot(null, com(0)).ok).toBe(false)
})
