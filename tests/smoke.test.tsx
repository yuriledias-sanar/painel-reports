import { render, screen } from '@testing-library/react'
import App from '../src/App'

test('renderiza o título do painel', () => {
  render(<App />)
  expect(screen.getByText('Painel de reports')).toBeInTheDocument()
})
