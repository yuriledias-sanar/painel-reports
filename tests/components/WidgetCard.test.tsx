import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WidgetCard } from '../../src/components/WidgetCard'
import type { Widget } from '../../src/domain/types'
import { HOJE, mkReport, mkWidget } from '../domain/helpers'

const reports = [
  mkReport({ dataReport: '2026-11-07' }), mkReport({ dataReport: '2026-11-08' }),
  mkReport({ dataReport: '2026-11-08' }), mkReport({ dataReport: '2026-11-22' }),
]

function Harness({ onChange }: { onChange: (w: Widget) => void }) {
  const [w, setW] = useState(mkWidget({ titulo: 'Edição', slaDias: 15, filtros: { etapas: ['Edição'] } }))
  return <WidgetCard widget={w} reports={reports} hoje={HOJE} onChange={x => { setW(x); onChange(x) }} onSelectSlice={() => {}} />
}

test('mostra a contagem de reports mais antigos que o SLA e a unidade', () => {
  render(<Harness onChange={() => {}} />)
  expect(screen.getByTestId('contagem')).toHaveTextContent('3')
  expect(screen.getByText('aulas')).toBeInTheDocument()
  expect(screen.getByText('Etapa: Edição · criadas há mais de 15 dias')).toBeInTheDocument()
})

test('mudar o SLA para 30 recalcula e mostra o estado vazio', async () => {
  const onChange = vi.fn()
  const user = userEvent.setup()
  render(<Harness onChange={onChange} />)
  const campo = screen.getByLabelText('Há mais de (dias)')
  await user.clear(campo)
  await user.type(campo, '30')
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ slaDias: 30 }))
  expect(screen.getByTestId('contagem')).toHaveTextContent('0')
  expect(screen.getByText('Nenhuma aula nesse critério.')).toBeInTheDocument()
})

test.each([['vazio', ''], ['negativo', '-3'], ['texto', 'abc']])('SLA %s não chama onChange e volta ao último valor válido ao sair', async (_n, digitado) => {
  const onChange = vi.fn()
  const user = userEvent.setup()
  render(<Harness onChange={onChange} />)
  const campo = screen.getByLabelText('Há mais de (dias)')
  await user.clear(campo)
  if (digitado) await user.type(campo, digitado)
  expect(onChange).not.toHaveBeenCalled()
  await user.tab()
  expect(campo).toHaveValue('15')
})

test('SLA decimal 2.7 vira 2', async () => {
  const onChange = vi.fn()
  const user = userEvent.setup()
  render(<Harness onChange={onChange} />)
  const campo = screen.getByLabelText('Há mais de (dias)')
  await user.clear(campo)
  await user.type(campo, '2.7')
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ slaDias: 2 }))
})

test('uma única aula usa o singular', () => {
  render(<WidgetCard widget={mkWidget({ titulo: 'X', slaDias: 26, filtros: { etapas: ['Edição'] } })} reports={reports} hoje={HOJE} onChange={() => {}} onSelectSlice={() => {}} />)
  expect(screen.getByTestId('contagem')).toHaveTextContent('1')
  expect(screen.getByText('aula')).toBeInTheDocument()
})
