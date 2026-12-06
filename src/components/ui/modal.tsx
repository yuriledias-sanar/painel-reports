import { useEffect, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

interface Props {
  titulo: string
  onClose: () => void
  children: ReactNode
  className?: string
}

/** Janela sobre o painel: fecha com Escape ou clique fora. */
export function Modal({ titulo, onClose, children, className }: Props) {
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div role="dialog" aria-modal="true" aria-label={titulo} className={cn('max-h-[90vh] w-full max-w-lg overflow-auto rounded-lg border border-line bg-surface p-5 text-ink shadow-xl', className)}>
        {children}
      </div>
    </div>
  )
}

export const botao = 'rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-page'
export const botaoPrimario = 'rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-surface hover:opacity-90'
