/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: 'var(--surface)',
        'surface-2': 'var(--surface-2)',
        page: 'var(--page)',
        line: 'var(--line)',
        'line-strong': 'var(--line-strong)',
        ink: 'var(--text-primary)',
        muted: 'var(--text-secondary)',
        accent: 'var(--accent)',
        'accent-soft': 'var(--accent-soft)',
        danger: 'var(--danger)',
      },
      // Uma escala só: card (cartões e janelas), menu, ctl (botões e campos).
      borderRadius: { card: 'var(--r-lg)', menu: 'var(--r-md)', ctl: 'var(--r-sm)' },
      boxShadow: { pop: 'var(--shadow-pop)' },
    },
  },
  plugins: [],
}
