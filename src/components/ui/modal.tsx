import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

interface Props {
  titulo: string
  onClose: () => void
  children: ReactNode
  className?: string
}

/** Janela sobre o painel: fecha com Escape ou clique fora. O foco entra nela ao abrir. */
export function Modal({ titulo, onClose, children, className }: Props) {
  const caixa = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [onClose])

  useEffect(() => { caixa.current?.focus({ preventScroll: true }) }, [])

  return (
    <div
      className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        ref={caixa} tabIndex={-1} role="dialog" aria-modal="true" aria-label={titulo}
        className={cn('pop-in max-h-[92vh] w-full max-w-lg overflow-auto rounded-t-card border border-line bg-surface p-5 text-ink shadow-pop outline-none sm:max-h-[90vh] sm:rounded-card sm:p-6', className)}
      >
        {children}
      </div>
    </div>
  )
}

export const botao = 'btn btn-secondary'
export const botaoPrimario = 'btn btn-primary'
