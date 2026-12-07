import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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
  await waitFor(() => expect(titulos()).toEqual([
    'Backlog pendente', 'Fora do SLA de resolução', 'Em análise', 'Aguardando Comunicação', 'Aguardando Coordenador',
    'Aguardando regravação', 'Slides', 'Edição', 'Pedagógico', 'Em investigação',
  ]))
})

test('o painel de resumo acompanha a BU e abre os reports da etapa', async () => {
  const user = userEvent.setup()
  const { ds } = fakeDs(dados)
  render(<App dataSource={ds} hoje={HOJE} />)
  await screen.findByRole('region', { name: 'Backlog pendente' })
  const resumo = screen.getByRole('complementary', { name: 'Resumo da BU' })
  expect(within(resumo).getByText('Em aberto').previousElementSibling).toHaveTextContent('2') // Sanarflix: 2 dos 3 reports
  await user.click(screen.getByRole('button', { name: 'Todas' }))
  await waitFor(() => expect(within(resumo).getByText('Em aberto').previousElementSibling).toHaveTextContent('3'))
  await user.click(within(resumo).getByRole('button', { name: 'Por etapa: Backlog, 2' }))
  const dialogo = await screen.findByRole('dialog', { name: /Etapa · Backlog/ })
  expect(within(dialogo).getByText('2 aulas')).toBeInTheDocument()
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

describe('edição do painel', () => {
  const dadosFlix = [
    mkReport({ bu: 'Sanarflix', etapa: 'Slides', categoria: 'Conteúdo', dataReport: '2026-11-01', titulo: 'Aula antiga A', responsaveis: ['Beatriz Maciel'] }),
    mkReport({ bu: 'Sanarflix', etapa: 'Slides', categoria: 'Conteúdo', dataReport: '2026-11-02', titulo: 'Aula antiga B' }),
    mkReport({ bu: 'Sanarflix', etapa: 'Slides', categoria: 'Slides', dataReport: '2026-11-03', titulo: 'Aula de slides' }),
  ]

  test('Restaurar pede confirmação; cancelar não mexe; confirmar volta ao padrão', async () => {
    const user = userEvent.setup()
    const resetConfig = vi.fn(async (bu: Parameters<DataSource['resetConfig']>[0]) => defaultConfig(bu))
    const { ds } = fakeDs(dadosFlix, { resetConfig })
    render(<App dataSource={ds} hoje={HOJE} />)
    const campo = () => within(screen.getByRole('region', { name: 'Backlog pendente' })).getByLabelText('Há mais de (dias)')
    await screen.findByRole('region', { name: 'Backlog pendente' })
    await user.clear(campo())
    await user.type(campo(), '3')

    await user.click(screen.getByRole('button', { name: 'Restaurar' }))
    const dialogo = screen.getByRole('dialog', { name: /restaurar/i })
    await user.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(resetConfig).not.toHaveBeenCalled()
    expect(campo()).toHaveValue('3')

    await user.click(screen.getByRole('button', { name: 'Restaurar' }))
    await user.click(within(screen.getByRole('dialog', { name: /restaurar/i })).getByRole('button', { name: 'Restaurar' }))
    await waitFor(() => expect(resetConfig).toHaveBeenCalledWith('Sanarflix'))
    await waitFor(() => expect(campo()).toHaveValue('7'))
  })

  test('Novo gráfico cria o widget e salva a config', async () => {
    const user = userEvent.setup()
    const { ds, saveConfig } = fakeDs(dadosFlix)
    render(<App dataSource={ds} hoje={HOJE} />)
    await screen.findByRole('region', { name: 'Backlog pendente' })
    await user.click(screen.getByRole('button', { name: /novo gráfico/i }))
    const dialogo = screen.getByRole('dialog', { name: 'Novo gráfico' })
    await user.type(within(dialogo).getByLabelText('Título'), 'Slides da Beatriz')
    await user.click(within(dialogo).getByRole('checkbox', { name: 'Beatriz Maciel' }))
    await user.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    const novo = await screen.findByRole('region', { name: 'Slides da Beatriz' })
    expect(within(novo).getByTestId('contagem')).toHaveTextContent('1')
    await waitFor(() => expect(saveConfig).toHaveBeenCalledWith('Sanarflix', expect.objectContaining({
      widgets: expect.arrayContaining([expect.objectContaining({ titulo: 'Slides da Beatriz', filtros: { responsaveis: ['Beatriz Maciel'] } })]),
    })))
  })

  test('Editar pelo menu do cartão altera o widget existente', async () => {
    const user = userEvent.setup()
    const { ds } = fakeDs(dadosFlix)
    render(<App dataSource={ds} hoje={HOJE} />)
    await screen.findByRole('region', { name: 'Slides' })
    await user.click(screen.getByRole('button', { name: 'Ações de Slides' }))
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }))
    const dialogo = screen.getByRole('dialog', { name: 'Editar gráfico' })
    const titulo = within(dialogo).getByLabelText('Título')
    await user.clear(titulo)
    await user.type(titulo, 'Slides renomeado')
    await user.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByRole('region', { name: 'Slides renomeado' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Slides' })).not.toBeInTheDocument()
  })

  test('clicar numa barra abre a lista só com os reports daquela fatia', async () => {
    const { ds } = fakeDs(dadosFlix)
    render(<App dataSource={ds} hoje={HOJE} />)
    const cartao = await screen.findByRole('region', { name: 'Slides' })
    // widget "Slides" (SLA 7) agrupa por categoria: barras Conteúdo (2) e Slides (1)
    await waitFor(() => expect(cartao.querySelectorAll('.recharts-bar-rectangle').length).toBeGreaterThan(0), { timeout: 4000 })
    fireEvent.click(cartao.querySelector('.recharts-bar-rectangle')!)
    const dialogo = await screen.findByRole('dialog', { name: /Slides · Conteúdo/ })
    expect(within(dialogo).getByText('2 aulas')).toBeInTheDocument()
    expect(within(dialogo).getByText('Aula antiga A')).toBeInTheDocument()
    expect(within(dialogo).queryByText('Aula de slides')).not.toBeInTheDocument()
  })
})

describe('atualizar dados', () => {
  const unico = (etapa: string) => [mkReport({ bu: 'Sanarflix', etapa, dataReport: '2026-11-01' })]
  const contagem = (nome: string) => within(screen.getByRole('region', { name: nome })).getByTestId('contagem')

  test('o botão relê os dados e a tela passa a mostrar a versão nova', async () => {
    const user = userEvent.setup()
    const loadReports = vi.fn()
      .mockResolvedValueOnce({ reports: unico('Backlog'), geradoEm: '2026-12-06T21:23:00Z' })
      .mockResolvedValueOnce({ reports: [...unico('Backlog'), ...unico('Backlog')], geradoEm: '2026-12-07T17:47:00Z' })
    const { ds } = fakeDs([], { loadReports })
    render(<App dataSource={ds} hoje={HOJE} />)
    await screen.findByRole('region', { name: 'Backlog pendente' })
    expect(contagem('Backlog pendente')).toHaveTextContent('1')
    expect(screen.getByText(/Dados de 06\/12\/2026/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Atualizar dados' }))
    expect(await screen.findByText('Dados atualizados.')).toBeInTheDocument()
    expect(contagem('Backlog pendente')).toHaveTextContent('2')
    expect(screen.getByText(/Dados de 07\/12\/2026/)).toBeInTheDocument()
    expect(loadReports).toHaveBeenCalledTimes(2)
  })

  test('sem novidade, avisa que já está atualizado e não mexe na tela', async () => {
    const user = userEvent.setup()
    const loadReports = vi.fn().mockResolvedValue({ reports: unico('Backlog'), geradoEm: '2026-12-06T21:23:00Z' })
    const { ds } = fakeDs([], { loadReports })
    render(<App dataSource={ds} hoje={HOJE} />)
    await screen.findByRole('region', { name: 'Backlog pendente' })
    await user.click(screen.getByRole('button', { name: 'Atualizar dados' }))
    expect(await screen.findByText('Já está com os dados mais recentes.')).toBeInTheDocument()
    expect(contagem('Backlog pendente')).toHaveTextContent('1')
  })

  test('se falhar, mantém os dados que já estavam na tela e avisa', async () => {
    const user = userEvent.setup()
    const loadReports = vi.fn()
      .mockResolvedValueOnce({ reports: unico('Backlog'), geradoEm: '2026-12-06T21:23:00Z' })
      .mockRejectedValueOnce(new Error('rede'))
    const { ds } = fakeDs([], { loadReports })
    render(<App dataSource={ds} hoje={HOJE} />)
    await screen.findByRole('region', { name: 'Backlog pendente' })
    await user.click(screen.getByRole('button', { name: 'Atualizar dados' }))
    expect(await screen.findByText(/Não foi possível atualizar agora/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument() // o erro de carga inicial não aparece
    expect(contagem('Backlog pendente')).toHaveTextContent('1')
    expect(screen.getByRole('button', { name: 'Atualizar dados' })).toBeEnabled()
  })

  test('ao voltar para a aba depois de mais de 5 min, atualiza sozinho', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      const loadReports = vi.fn()
        .mockResolvedValueOnce({ reports: unico('Backlog'), geradoEm: '2026-12-06T21:23:00Z' })
        .mockResolvedValueOnce({ reports: [...unico('Backlog'), ...unico('Backlog')], geradoEm: '2026-12-07T17:47:00Z' })
      const { ds } = fakeDs([], { loadReports })
      render(<App dataSource={ds} hoje={HOJE} />)
      await screen.findByRole('region', { name: 'Backlog pendente' })

      vi.setSystemTime(Date.now() + 2 * 60_000) // volta cedo: não relê
      document.dispatchEvent(new Event('visibilitychange'))
      expect(loadReports).toHaveBeenCalledTimes(1)

      vi.setSystemTime(Date.now() + 6 * 60_000) // passou de 5 min: relê
      document.dispatchEvent(new Event('visibilitychange'))
      await waitFor(() => expect(contagem('Backlog pendente')).toHaveTextContent('2'))
      expect(loadReports).toHaveBeenCalledTimes(2)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('atualizar direto do monday', () => {
  const um = (etapa: string, n = 1) => Array.from({ length: n }, () => mkReport({ bu: 'Sanarflix', etapa, dataReport: '2026-11-01' }))
  const contagem = (nome: string) => within(screen.getByRole('region', { name: nome })).getByTestId('contagem')
  const PUBLICADO = '2026-12-07T10:00:00.000Z'
  const AO_VIVO = '2026-12-07T17:59:00.000Z'

  test('o clique consulta o monday ao vivo e mostra os dados novos', async () => {
    const user = userEvent.setup()
    const loadReportsAoVivo = vi.fn().mockResolvedValue({ reports: um('Backlog', 3), geradoEm: AO_VIVO })
    const loadReports = vi.fn().mockResolvedValue({ reports: um('Backlog', 1), geradoEm: PUBLICADO })
    const { ds } = fakeDs([], { loadReports, loadReportsAoVivo })
    render(<App dataSource={ds} hoje={HOJE} />)
    await screen.findByRole('region', { name: 'Backlog pendente' })
    expect(contagem('Backlog pendente')).toHaveTextContent('1')

    await user.click(screen.getByRole('button', { name: 'Atualizar dados' }))
    expect(await screen.findByText('Dados atualizados direto do monday.')).toBeInTheDocument()
    expect(contagem('Backlog pendente')).toHaveTextContent('3')
    expect(loadReportsAoVivo).toHaveBeenCalledTimes(1)
    expect(loadReports).toHaveBeenCalledTimes(1) // só a carga inicial
  })

  test('se o monday ao vivo falhar, cai para o arquivo publicado e avisa', async () => {
    const user = userEvent.setup()
    const loadReportsAoVivo = vi.fn().mockRejectedValue(new Error('503'))
    const loadReports = vi.fn()
      .mockResolvedValueOnce({ reports: um('Backlog', 1), geradoEm: '2026-12-06T21:23:00.000Z' })
      .mockResolvedValueOnce({ reports: um('Backlog', 2), geradoEm: PUBLICADO })
    const { ds } = fakeDs([], { loadReports, loadReportsAoVivo })
    render(<App dataSource={ds} hoje={HOJE} />)
    await screen.findByRole('region', { name: 'Backlog pendente' })
    await user.click(screen.getByRole('button', { name: 'Atualizar dados' }))
    expect(await screen.findByText(/Não consegui consultar o monday agora. Mostrei os dados da última publicação/)).toBeInTheDocument()
    expect(contagem('Backlog pendente')).toHaveTextContent('2')
  })

  test('dados publicados mais antigos que os da tela nunca os substituem', async () => {
    const user = userEvent.setup()
    const loadReportsAoVivo = vi.fn().mockResolvedValue({ reports: um('Backlog', 3), geradoEm: AO_VIVO })
    const loadReports = vi.fn().mockResolvedValue({ reports: um('Backlog', 1), geradoEm: PUBLICADO })
    const { ds } = fakeDs([], { loadReports, loadReportsAoVivo })
    render(<App dataSource={ds} hoje={HOJE} />)
    await screen.findByRole('region', { name: 'Backlog pendente' })
    await user.click(screen.getByRole('button', { name: 'Atualizar dados' }))
    await screen.findByText('Dados atualizados direto do monday.')
    // atualização automática ao voltar para a aba, 6 min depois: relê o publicado (mais antigo) e não troca nada
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      vi.setSystemTime(Date.now() + 6 * 60_000)
      document.dispatchEvent(new Event('visibilitychange'))
      await waitFor(() => expect(loadReports).toHaveBeenCalledTimes(2))
      expect(contagem('Backlog pendente')).toHaveTextContent('3')
    } finally {
      vi.useRealTimers()
    }
  })
})
