import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DrillDown } from '../../src/components/DrillDown'
import { HOJE, mkReport } from '../domain/helpers'

const rs = [
  mkReport({ titulo: 'Recente', dataReport: '2026-12-01', curso: 'Cardio', responsaveis: ['Ana'], url: 'https://monday.test/a' }),
  mkReport({ titulo: 'Sem data', dataReport: null, url: 'https://monday.test/b' }),
  mkReport({ titulo: 'Antigo', dataReport: '2026-11-01', url: 'https://monday.test/c' }),
]

test('lista os reports do mais antigo para o mais novo, com sem-data no fim, e a contagem', () => {
  render(<DrillDown reports={rs} hoje={HOJE} titulo="Slides · Conteúdo" onClose={() => {}} />)
  const dialogo = screen.getByRole('dialog', { name: 'Slides · Conteúdo' })
  expect(within(dialogo).getByText('3 aulas')).toBeInTheDocument()
  const titulos = within(dialogo).getAllByRole('row').slice(1).map(r => within(r).getAllByRole('cell')[0].textContent)
  expect(titulos).toEqual(['Antigo', 'Recente', 'Sem data'])
})

test('mostra dias de idade e traço quando não há data', () => {
  render(<DrillDown reports={rs} hoje={HOJE} titulo="X" onClose={() => {}} />)
  const linhaAntigo = screen.getByText('Antigo').closest('tr')!
  expect(within(linhaAntigo).getByText('33')).toBeInTheDocument()
  const linhaSemData = screen.getByText('Sem data').closest('tr')!
  expect(within(linhaSemData).getAllByText('—').length).toBeGreaterThanOrEqual(2)
})

test('link abre o item no monday em nova aba, com rel seguro', () => {
  render(<DrillDown reports={rs} hoje={HOJE} titulo="X" onClose={() => {}} />)
  const link = within(screen.getByText('Recente').closest('tr')!).getByRole('link', { name: /abrir no monday/i })
  expect(link).toHaveAttribute('href', 'https://monday.test/a')
  expect(link).toHaveAttribute('target', '_blank')
  expect(link).toHaveAttribute('rel', 'noopener noreferrer')
})

test('fecha com o botão e com Escape', async () => {
  const onClose = vi.fn()
  const user = userEvent.setup()
  render(<DrillDown reports={rs} hoje={HOJE} titulo="X" onClose={onClose} />)
  await user.click(screen.getByRole('button', { name: 'Fechar' }))
  await user.keyboard('{Escape}')
  expect(onClose).toHaveBeenCalledTimes(2)
})

test('lista vazia mostra mensagem', () => {
  render(<DrillDown reports={[]} hoje={HOJE} titulo="X" onClose={() => {}} />)
  expect(screen.getByText('Nenhuma aula nesse critério.')).toBeInTheDocument()
})
