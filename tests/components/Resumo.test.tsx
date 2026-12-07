import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Resumo } from '../../src/components/Resumo'
import { HOJE, mkReport } from '../domain/helpers'

const reports = [
  mkReport({ etapa: 'Edição', categoria: 'Slides', dataReport: '2026-11-24' }), // 10 dias
  mkReport({ etapa: 'Edição', categoria: 'Conteúdo', dataReport: '2026-11-14' }), // 20 dias
  mkReport({ etapa: 'Slides', categoria: 'Categoria nova', dataReport: '2026-11-04' }), // 30 dias
]

test('mostra os números-chave: em aberto, etapas, mais antigo e idade média', () => {
  render(<Resumo reports={reports} hoje={HOJE} onAbrir={() => {}} />)
  const numero = (legenda: string) => screen.getByText(legenda).previousElementSibling
  expect(numero('Em aberto')).toHaveTextContent('3')
  expect(numero('Etapas')).toHaveTextContent('2')
  expect(numero('Mais antigo')).toHaveTextContent('30')
  expect(numero('Idade média')).toHaveTextContent('20')
})

test('lista por etapa em ordem decrescente e agrupa categorias sem cor própria em "Outras"', () => {
  render(<Resumo reports={reports} hoje={HOJE} onAbrir={() => {}} />)
  const nomes = (titulo: string) => screen.getAllByRole('button', { name: new RegExp(`^${titulo}:`) }).map(b => b.getAttribute('aria-label'))
  expect(nomes('Por etapa')).toEqual(['Por etapa: Edição, 2', 'Por etapa: Slides, 1'])
  expect(nomes('Por categoria')).toEqual(['Por categoria: Conteúdo, 1', 'Por categoria: Slides, 1', 'Por categoria: Outras, 1'])
})

test('clicar numa linha entrega só os reports daquela fatia', async () => {
  const onAbrir = vi.fn()
  render(<Resumo reports={reports} hoje={HOJE} onAbrir={onAbrir} />)
  await userEvent.click(screen.getByRole('button', { name: 'Por etapa: Edição, 2' }))
  expect(onAbrir).toHaveBeenCalledWith('Etapa · Edição', [reports[0], reports[1]])
  await userEvent.click(screen.getByRole('button', { name: 'Por categoria: Outras, 1' }))
  expect(onAbrir).toHaveBeenLastCalledWith('Categoria · Outras', [reports[2]])
})

test('sem reports: traços nos números e aviso, sem listas', () => {
  render(<Resumo reports={[]} hoje={HOJE} onAbrir={() => {}} />)
  const aside = screen.getByRole('complementary', { name: 'Resumo da BU' })
  expect(within(aside).getByText('Nenhum report em aberto nesta BU.')).toBeInTheDocument()
  expect(within(aside).queryByRole('button')).not.toBeInTheDocument()
  expect(screen.getByText('Mais antigo').previousElementSibling).toHaveTextContent('—')
})
