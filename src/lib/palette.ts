/**
 * Cores das categorias, pela ordem fixa da paleta categórica validada (skill dataviz):
 * a cor segue o NOME da categoria, nunca a posição no gráfico. Categorias fora da lista
 * se juntam em "Outras" (cinza neutro). Os valores de cada slot ficam em src/index.css.
 */
export const CATEGORIAS_FIXAS = ['Conteúdo', 'Slides', 'Professor', 'Reprodução do vídeo', 'Áudio', 'Imagem', 'Tema'] as const
export const OUTRAS = 'Outras'

/** Nome visual da categoria: ela mesma se tem cor própria, senão "Outras". */
export function chaveVisual(nome: string): string {
  return (CATEGORIAS_FIXAS as readonly string[]).includes(nome) ? nome : OUTRAS
}

export function corDaCategoria(nome: string): string {
  const i = (CATEGORIAS_FIXAS as readonly string[]).indexOf(nome)
  return i === -1 ? 'var(--series-other)' : `var(--series-${i + 1})`
}

/** Ordem para empilhar/legendar: as fixas na ordem da paleta, "Outras" por último. */
export function ordenarVisuais(chaves: string[]): string[] {
  const rank = (c: string) => {
    const i = (CATEGORIAS_FIXAS as readonly string[]).indexOf(c)
    return i === -1 ? CATEGORIAS_FIXAS.length : i
  }
  return [...chaves].sort((a, b) => rank(a) - rank(b))
}
