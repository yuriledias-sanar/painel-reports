import { render, screen, waitFor, within } from '@testing-library/react'
import { WidgetChart } from '../../src/components/WidgetChart'
import type { GroupCount } from '../../src/domain/types'

const pilha: GroupCount[] = [
  { chave: 'Slides', total: 11, partes: { Conteúdo: 11 } },
  { chave: 'Pedagógico', total: 6, partes: { Conteúdo: 4, Slides: 2 } },
  { chave: 'Edição', total: 3, partes: { Slides: 3 } },
]

function textosDoSvg(container: HTMLElement): string[] {
  return [...container.querySelectorAll('svg text')].map(t => t.textContent ?? '')
}

test('gráfico empilhado mostra o total no topo de cada barra, uma vez só', async () => {
  const { container } = render(<WidgetChart grupos={pilha} agruparPor="etapa" empilharPor="categoria" titulo="Fora do SLA" />)
  // o Recharts só desenha os rótulos ao fim da animação; 11 e 6 não colidem com os ticks do eixo (0,3,6,9,12 → 6 e 3 sim)
  await waitFor(() => expect(textosDoSvg(container)).toContain('11'), { timeout: 4000 })
  const rotulos = [...container.querySelectorAll('svg text')].filter(t => t.getAttribute('text-anchor') === 'middle' && t.getAttribute('font-size') === '12')
  expect(rotulos.map(t => t.textContent).sort()).toEqual(['11', '3', '6'])
})

test('legenda aparece com 2 ou mais séries, na ordem fixa da paleta', () => {
  render(<WidgetChart grupos={pilha} agruparPor="etapa" empilharPor="categoria" titulo="Fora do SLA" />)
  const itens = within(screen.getByLabelText('Legenda')).getAllByRole('listitem').map(li => li.textContent)
  expect(itens).toEqual(['Conteúdo', 'Slides'])
})

test('categorias sem cor própria se juntam em "Outras" na legenda', () => {
  const g: GroupCount[] = [{ chave: 'Pós', total: 3, partes: { Alternativa: 2, Gabarito: 1 } }]
  render(<WidgetChart grupos={g} agruparPor="etapa" empilharPor="categoria" titulo="X" />)
  expect(screen.queryByLabelText('Legenda')).not.toBeInTheDocument() // uma só série visual: sem legenda
  const g2: GroupCount[] = [{ chave: 'Pós', total: 4, partes: { Conteúdo: 1, Alternativa: 2, Gabarito: 1 } }]
  render(<WidgetChart grupos={g2} agruparPor="etapa" empilharPor="categoria" titulo="Y" />)
  const itens = within(screen.getByLabelText('Legenda')).getAllByRole('listitem').map(li => li.textContent)
  expect(itens).toEqual(['Conteúdo', 'Outras'])
})

test('gráfico simples mostra o valor no topo e tem tabela acessível', () => {
  const g: GroupCount[] = [{ chave: 'Conteúdo', total: 9, partes: {} }]
  const { container } = render(<WidgetChart grupos={g} agruparPor="categoria" titulo="Pedagógico" />)
  expect(textosDoSvg(container)).toContain('9')
  expect(screen.getByRole('table', { name: 'Pedagógico' })).toBeInTheDocument()
})

describe('rótulos do eixo X não se sobrepõem', () => {
  const grupo = (chave: string): GroupCount => ({ chave, total: 1, partes: {} })
  const girados = (c: HTMLElement) => [...c.querySelectorAll('svg text')].filter(t => (t.getAttribute('transform') ?? '').startsWith('rotate'))

  test('com mais de 4 barras os nomes são girados', () => {
    const { container } = render(<WidgetChart grupos={['Conteúdo', 'Gabarito', 'Slides', 'Alternativa', 'Professor', 'Tema'].map(grupo)} agruparPor="categoria" titulo="Muitas" />)
    expect(girados(container).length).toBeGreaterThanOrEqual(6)
  })
  test('com até 4 barras ficam na horizontal', () => {
    const { container } = render(<WidgetChart grupos={['Conteúdo', 'Slides'].map(grupo)} agruparPor="categoria" titulo="Poucas" />)
    expect(girados(container)).toHaveLength(0)
  })
})
