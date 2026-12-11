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

describe('filtro rápido: clicar no nome da barra a tira da amostra', () => {
  const rs = [
    mkReport({ etapa: 'Aguardando Comunicação', dataReport: '2026-11-01' }),
    mkReport({ etapa: 'Aguardando Comunicação', dataReport: '2026-11-02' }),
    mkReport({ etapa: 'Aguardando Comunicação', dataReport: '2026-11-03' }),
    mkReport({ etapa: 'Edição', dataReport: '2026-11-01' }),
    mkReport({ etapa: 'Slides', dataReport: '2026-11-01' }),
  ]
  const montar = () => render(
    <WidgetCard widget={mkWidget({ titulo: 'Fora do SLA', agruparPor: 'etapa', slaDias: 15 })} reports={rs} hoje={HOJE} onChange={() => {}} onSelectSlice={() => {}} />,
  )

  test('a barra some, o total é recalculado e aparece o aviso de ocultos', async () => {
    const user = userEvent.setup()
    montar()
    expect(screen.getByTestId('contagem')).toHaveTextContent('5')
    await user.click(screen.getByRole('button', { name: 'Ocultar Aguardando Comunicação da amostra' }))
    expect(screen.getByTestId('contagem')).toHaveTextContent('2')
    expect(screen.queryByRole('button', { name: 'Ocultar Aguardando Comunicação da amostra' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ocultar Edição da amostra' })).toBeInTheDocument()
    expect(screen.getByLabelText('Ocultos da amostra')).toHaveTextContent('Aguardando Comunicação')
  })

  test('clicar no item oculto traz a barra de volta', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(screen.getByRole('button', { name: 'Ocultar Edição da amostra' }))
    expect(screen.getByTestId('contagem')).toHaveTextContent('4')
    await user.click(screen.getByRole('button', { name: 'Mostrar Edição de novo' }))
    expect(screen.getByTestId('contagem')).toHaveTextContent('5')
    expect(screen.queryByLabelText('Ocultos da amostra')).not.toBeInTheDocument()
  })

  test('"Mostrar tudo" aparece com 2 ou mais ocultos e limpa todos', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(screen.getByRole('button', { name: 'Ocultar Edição da amostra' }))
    expect(screen.queryByRole('button', { name: 'Mostrar tudo' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Ocultar Slides da amostra' }))
    await user.click(screen.getByRole('button', { name: 'Mostrar tudo' }))
    expect(screen.getByTestId('contagem')).toHaveTextContent('5')
  })

  test('ocultar tudo mostra o aviso e ainda permite voltar', async () => {
    const user = userEvent.setup()
    montar()
    for (const n of ['Aguardando Comunicação', 'Edição', 'Slides']) await user.click(screen.getByRole('button', { name: `Ocultar ${n} da amostra` }))
    expect(screen.getByTestId('contagem')).toHaveTextContent('0')
    expect(screen.getByText('Tudo foi ocultado da amostra.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Mostrar tudo' }))
    expect(screen.getByTestId('contagem')).toHaveTextContent('5')
  })

  test('funciona pelo teclado (Enter) e é independente por cartão', async () => {
    const user = userEvent.setup()
    render(
      <>
        <WidgetCard widget={mkWidget({ id: 'a', titulo: 'A', agruparPor: 'etapa', slaDias: 15 })} reports={rs} hoje={HOJE} onChange={() => {}} />
        <WidgetCard widget={mkWidget({ id: 'b', titulo: 'B', agruparPor: 'etapa', slaDias: 15 })} reports={rs} hoje={HOJE} onChange={() => {}} />
      </>,
    )
    const [primeiro] = screen.getAllByRole('button', { name: 'Ocultar Edição da amostra' })
    primeiro!.focus()
    await user.keyboard('{Enter}')
    const contagens = screen.getAllByTestId('contagem').map(e => e.textContent)
    expect(contagens).toEqual(['4', '5'])
  })
})
