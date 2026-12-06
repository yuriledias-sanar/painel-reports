import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Dashboard } from '../../src/components/Dashboard'
import { defaultConfig } from '../../src/domain/defaults'
import { HOJE, mkReport } from '../domain/helpers'

// jsdom não arrasta nem mede: a grade vira um botão que dispara onLayoutChange.
vi.mock('react-grid-layout', () => ({
  default: ({ children, layout, onLayoutChange }: { children: React.ReactNode; layout: { i: string; x: number; y: number; w: number; h: number }[]; onLayoutChange: (l: unknown) => void }) => (
    <div data-testid="grade">
      <button onClick={() => onLayoutChange(layout.map(l => (l.i === 'backlog' ? { ...l, x: 6, y: 1, w: 3, h: 5 } : l)))}>mover backlog</button>
      <button onClick={() => onLayoutChange(layout)}>mesmo layout</button>
      {children}
    </div>
  ),
  useContainerWidth: () => ({ width: 1200, containerRef: { current: null }, mounted: true }),
}))

const reports = [mkReport({ etapa: 'Backlog', dataReport: '2026-11-01' })]
const montar = (extra: Partial<Parameters<typeof Dashboard>[0]> = {}) => {
  const onConfigChange = vi.fn()
  const config = defaultConfig('Sanarflix')
  render(<Dashboard config={config} reports={reports} hoje={HOJE} onConfigChange={onConfigChange} {...extra} />)
  return { onConfigChange, config, user: userEvent.setup() }
}

test('renderiza um cartão por widget', () => {
  montar()
  expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(6)
})

test('mover um cartão salva as novas posições mantendo os mesmos ids', async () => {
  const { onConfigChange, config, user } = montar()
  await user.click(screen.getByText('mover backlog'))
  expect(onConfigChange).toHaveBeenCalledTimes(1)
  const nova = onConfigChange.mock.calls[0][0]
  expect(nova.widgets.map((w: { id: string }) => w.id)).toEqual(config.widgets.map(w => w.id))
  expect(nova.widgets[0].layout).toEqual({ x: 6, y: 1, w: 3, h: 5 })
})

test('layout idêntico ao atual não dispara salvamento', async () => {
  const { onConfigChange, user } = montar()
  await user.click(screen.getByText('mesmo layout'))
  expect(onConfigChange).not.toHaveBeenCalled()
})

test('menu do cartão: Duplicar cria cópia', async () => {
  const { onConfigChange, user } = montar()
  await user.click(screen.getByRole('button', { name: 'Ações de Backlog pendente' }))
  await user.click(screen.getByRole('menuitem', { name: 'Duplicar' }))
  const nova = onConfigChange.mock.calls[0][0]
  expect(nova.widgets).toHaveLength(7)
  expect(nova.widgets[6].titulo).toBe('Backlog pendente (cópia)')
})

test('menu do cartão: Excluir remove só aquele widget', async () => {
  const { onConfigChange, user } = montar()
  await user.click(screen.getByRole('button', { name: 'Ações de Slides' }))
  await user.click(screen.getByRole('menuitem', { name: 'Excluir' }))
  const nova = onConfigChange.mock.calls[0][0]
  expect(nova.widgets.map((w: { titulo: string }) => w.titulo)).not.toContain('Slides')
  expect(nova.widgets).toHaveLength(5)
})

test('menu do cartão: Editar entrega o widget a quem edita', async () => {
  const onEditar = vi.fn()
  const { user } = montar({ onEditar })
  await user.click(screen.getByRole('button', { name: 'Ações de Pedagógico' }))
  await user.click(screen.getByRole('menuitem', { name: 'Editar' }))
  expect(onEditar).toHaveBeenCalledWith(expect.objectContaining({ titulo: 'Pedagógico' }))
})

test('o menu fecha depois de escolher uma ação', async () => {
  const { user } = montar()
  await user.click(screen.getByRole('button', { name: 'Ações de Backlog pendente' }))
  await user.click(screen.getByRole('menuitem', { name: 'Duplicar' }))
  expect(within(screen.getByTestId('grade')).queryByRole('menu')).not.toBeInTheDocument()
})
