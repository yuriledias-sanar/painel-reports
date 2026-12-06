import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../src/App'
import type { DataSource } from '../../src/data/dataSource'
import { defaultConfig } from '../../src/domain/defaults'
import type { Report } from '../../src/domain/types'
import { HOJE, mkReport } from '../domain/helpers'

function fakeDs(reports: Report[], extra: Partial<DataSource> = {}) {
  const saveConfig = vi.fn(async () => {})
  const ds: DataSource = {
    loadReports: async () => ({ reports, geradoEm: '2026-12-06T21:23:00Z' }),
    loadConfig: async bu => defaultConfig(bu),
    saveConfig,
    resetConfig: async bu => defaultConfig(bu),
    ...extra,
  }
  return { ds, saveConfig }
}

const dados = [
  mkReport({ bu: 'Sanarflix', etapa: 'Backlog', dataReport: '2026-11-01' }),
  mkReport({ bu: 'Sanarflix', etapa: 'Slides', dataReport: '2026-11-01' }),
  mkReport({ bu: 'Cetrus', etapa: 'Backlog', dataReport: '2026-11-01' }),
]

const titulos = () => screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent)

test('mostra o título, a data dos dados e os 6 widgets do Sanarflix (BU padrão)', async () => {
  const { ds } = fakeDs(dados)
  render(<App dataSource={ds} hoje={HOJE} />)
  expect(screen.getByRole('heading', { level: 1, name: 'Painel de reports' })).toBeInTheDocument()
  await screen.findByRole('region', { name: 'Backlog pendente' })
  expect(titulos()).toEqual(['Backlog pendente', 'Fora do SLA de resolução', 'Edição', 'Slides', 'Pedagógico', 'Em investigação'])
  expect(screen.getByText(/Dados de 06\/12\/2026/)).toBeInTheDocument()
})

test('trocar a BU troca o conjunto de widgets', async () => {
  const user = userEvent.setup()
  const { ds } = fakeDs(dados)
  render(<App dataSource={ds} hoje={HOJE} />)
  await screen.findByRole('region', { name: 'Backlog pendente' })
  await user.click(screen.getByRole('button', { name: 'Cetrus' }))
  await waitFor(() => expect(titulos()).toEqual(['Backlog pendente', 'Fora do SLA de resolução', 'Edição']))
  await user.click(screen.getByRole('button', { name: 'Todas' }))
  await waitFor(() => expect(titulos()).toEqual(['Backlog pendente', 'Fora do SLA de resolução']))
})

test('cada BU só conta os seus reports', async () => {
  const user = userEvent.setup()
  const { ds } = fakeDs(dados)
  render(<App dataSource={ds} hoje={HOJE} />)
  const backlog = () => within(screen.getByRole('region', { name: 'Backlog pendente' })).getByTestId('contagem')
  await waitFor(() => expect(backlog()).toHaveTextContent('1')) // Sanarflix: 1 em Backlog há mais de 7 dias
  await user.click(screen.getByRole('button', { name: 'Todas' }))
  await waitFor(() => expect(backlog()).toHaveTextContent('2')) // Todas: Sanarflix + Cetrus
})

test('SLA alterado é salvo na BU certa e preservado ao trocar de BU e voltar', async () => {
  const user = userEvent.setup()
  const { ds, saveConfig } = fakeDs(dados)
  render(<App dataSource={ds} hoje={HOJE} />)
  const campo = () => within(screen.getByRole('region', { name: 'Backlog pendente' })).getByLabelText('Há mais de (dias)')
  await screen.findByRole('region', { name: 'Backlog pendente' })
  await user.clear(campo())
  await user.type(campo(), '3')
  await waitFor(() => expect(saveConfig).toHaveBeenCalledWith('Sanarflix', expect.objectContaining({
    widgets: expect.arrayContaining([expect.objectContaining({ id: 'backlog', slaDias: 3 })]),
  })))
  await user.click(screen.getByRole('button', { name: 'Pós' }))
  await waitFor(() => expect(titulos()).toContain('Em análise'))
  await user.click(screen.getByRole('button', { name: 'Sanarflix' }))
  await waitFor(() => expect(campo()).toHaveValue('3'))
})

test('falha ao carregar os dados mostra mensagem de erro', async () => {
  const { ds } = fakeDs([], { loadReports: async () => { throw new Error('Não foi possível carregar os dados (404).') } })
  render(<App dataSource={ds} hoje={HOJE} />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar os dados (404).')
})
