import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WidgetEditor } from '../../src/components/WidgetEditor'
import { mkWidget } from '../domain/helpers'

const etapas = ['Backlog', 'Edição', 'Slides']
const responsaveis = ['Ana', 'Bia']

function abrir(props: Partial<Parameters<typeof WidgetEditor>[0]> = {}) {
  const onSave = vi.fn()
  const onClose = vi.fn()
  render(<WidgetEditor open widget={null} etapasDisponiveis={etapas} responsaveisDisponiveis={responsaveis} onSave={onSave} onClose={onClose} {...props} />)
  return { onSave, onClose, user: userEvent.setup() }
}

test('lista as etapas e responsáveis disponíveis como opções', () => {
  abrir()
  for (const e of etapas) expect(screen.getByRole('checkbox', { name: e })).toBeInTheDocument()
  for (const r of responsaveis) expect(screen.getByRole('checkbox', { name: r })).toBeInTheDocument()
})

test('salvar sem título é bloqueado com mensagem', async () => {
  const { onSave, user } = abrir()
  await user.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(onSave).not.toHaveBeenCalled()
  expect(screen.getByText('Informe um título.')).toBeInTheDocument()
})

test('SLA negativo ou decimal é recusado', async () => {
  const { onSave, user } = abrir()
  await user.type(screen.getByLabelText('Título'), 'X')
  const sla = screen.getByLabelText('SLA (dias)')
  await user.clear(sla)
  await user.type(sla, '-1')
  await user.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(onSave).not.toHaveBeenCalled()
  expect(screen.getByText('Informe um número inteiro de dias, 0 ou mais.')).toBeInTheDocument()
})

test('salvar devolve o widget com os filtros e agrupamentos escolhidos', async () => {
  const { onSave, user } = abrir()
  await user.type(screen.getByLabelText('Título'), 'Meu gráfico')
  await user.click(screen.getByRole('checkbox', { name: 'Slides' }))
  await user.click(screen.getByRole('checkbox', { name: 'Edição' }))
  await user.selectOptions(screen.getByLabelText('Agrupar por'), 'responsavel')
  await user.selectOptions(screen.getByLabelText('Empilhar por'), 'categoria')
  const sla = screen.getByLabelText('SLA (dias)')
  await user.clear(sla)
  await user.type(sla, '10')
  await user.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(onSave).toHaveBeenCalledTimes(1)
  expect(onSave.mock.calls[0][0]).toEqual({
    id: '', titulo: 'Meu gráfico', filtros: { etapas: ['Edição', 'Slides'] }, agruparPor: 'responsavel', empilharPor: 'categoria', slaDias: 10,
    layout: { x: 0, y: 0, w: 4, h: 3 },
  })
})

test('"Excluir as etapas marcadas" vira excluirEtapas; responsáveis viram filtro', async () => {
  const { onSave, user } = abrir()
  await user.type(screen.getByLabelText('Título'), 'Y')
  await user.click(screen.getByRole('checkbox', { name: 'Backlog' }))
  await user.click(screen.getByRole('checkbox', { name: 'Excluir as etapas marcadas' }))
  await user.click(screen.getByRole('checkbox', { name: 'Bia' }))
  await user.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(onSave.mock.calls[0][0].filtros).toEqual({ excluirEtapas: ['Backlog'], responsaveis: ['Bia'] })
})

test('editar widget existente vem preenchido e preserva id e layout', async () => {
  const w = mkWidget({ id: 'abc', titulo: 'Original', slaDias: 5, filtros: { etapas: ['Edição'] }, layout: { x: 2, y: 3, w: 5, h: 4 } })
  const { onSave, user } = abrir({ widget: w })
  expect(screen.getByLabelText('Título')).toHaveValue('Original')
  expect(screen.getByRole('checkbox', { name: 'Edição' })).toBeChecked()
  expect(screen.getByLabelText('SLA (dias)')).toHaveValue('5')
  await user.type(screen.getByLabelText('Título'), ' 2')
  await user.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(onSave.mock.calls[0][0]).toMatchObject({ id: 'abc', titulo: 'Original 2', layout: { x: 2, y: 3, w: 5, h: 4 }, slaDias: 5 })
})

test('cancelar fecha sem salvar', async () => {
  const { onSave, onClose, user } = abrir()
  await user.click(screen.getByRole('button', { name: 'Cancelar' }))
  expect(onClose).toHaveBeenCalled()
  expect(onSave).not.toHaveBeenCalled()
})

test('fechado não renderiza nada', () => {
  render(<WidgetEditor open={false} widget={null} etapasDisponiveis={etapas} responsaveisDisponiveis={responsaveis} onSave={() => {}} onClose={() => {}} />)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
