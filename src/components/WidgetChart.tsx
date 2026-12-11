import { useEffect, useRef, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { GroupBy, GroupCount } from '../domain/types'
import { chaveVisual, corDaCategoria, ordenarVisuais } from '../lib/palette'

interface Props {
  grupos: GroupCount[]
  agruparPor: GroupBy
  empilharPor?: GroupBy
  titulo: string
  onSelect?: (chave: string, parte?: string) => void
  /** Clique no nome da barra: tira essa barra da amostra (temporário, só neste cartão). */
  onOcultar?: (chave: string) => void
}

type Linha = { chave: string; total: number; zero: number } & Record<string, number | string>

function corDaParte(chave: string, empilharPor: GroupBy | undefined, indice: number): string {
  if (empilharPor === 'categoria') return corDaCategoria(chave)
  return indice < 7 ? `var(--series-${indice + 1})` : 'var(--series-other)'
}

function encurtar(texto: string, max = 14): string {
  return texto.length > max ? `${texto.slice(0, max - 1)}…` : texto
}

/** Quebra o nome em até duas linhas de no máximo `max` letras, sem cortar palavras; o resto vira reticências. */
function quebrar(texto: string, max: number): string[] {
  const linhas: string[] = []
  let atual = ''
  for (const palavra of texto.split(' ')) {
    if (atual && `${atual} ${palavra}`.length > max) { linhas.push(atual); atual = palavra } else atual = atual ? `${atual} ${palavra}` : palavra
  }
  linhas.push(atual)
  const duas = linhas.slice(0, 2).map(l => encurtar(l, max))
  if (linhas.length > 2) duas[1] = encurtar(`${linhas[1]} ${linhas.slice(2).join(' ')}`, max)
  return duas
}

/**
 * Nome da barra no eixo X. Com espaço (cartão largo para o número de barras) fica reto, em até duas linhas;
 * sem espaço gira 35° e encurta. O nome completo sempre aparece no tooltip.
 */
function TickX({ x, y, payload, girar, maxLetras, onOcultar }: { x?: number; y?: number; payload?: { value: string }; girar: boolean; maxLetras: number; onOcultar?: (chave: string) => void }) {
  const px = Number(x)
  const py = Number(y) + 14
  const texto = String(payload?.value ?? '')
  // Com onOcultar, o nome vira um botão: clique (ou Enter/Espaço) tira a barra da amostra.
  const interativo = onOcultar
    ? {
        role: 'button' as const, tabIndex: 0, 'aria-label': `Ocultar ${texto} da amostra`, style: { cursor: 'pointer' },
        onClick: () => onOcultar(texto),
        onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOcultar(texto) } },
      }
    : {}
  const dica = onOcultar ? <title>{`${texto} · clique para ocultar da amostra`}</title> : null
  if (girar) {
    return (
      <text x={px} y={py} fill="var(--text-secondary)" fontSize={12} textAnchor="end" transform={`rotate(-35 ${px} ${py})`} {...interativo}>
        {dica}{encurtar(texto, 13)}
      </text>
    )
  }
  return (
    <text x={px} y={py} fill="var(--text-secondary)" fontSize={12} textAnchor="middle" {...interativo}>
      {dica}{quebrar(texto, maxLetras).map((linha, i) => <tspan key={i} x={px} dy={i === 0 ? 0 : 14}>{linha}</tspan>)}
    </text>
  )
}

/** Largura do espaço do gráfico; 0 enquanto não medida (jsdom, primeira pintura). */
function useLargura() {
  const ref = useRef<HTMLDivElement>(null)
  const [largura, setLargura] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    setLargura(el.getBoundingClientRect().width)
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setLargura(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, largura] as const
}

function chaveClicada(d: unknown): string | undefined {
  const x = d as { payload?: { chave?: string }; chave?: string } | undefined
  return x?.payload?.chave ?? x?.chave
}

export function WidgetChart({ grupos, agruparPor, empilharPor, titulo, onSelect, onOcultar }: Props) {
  const visuais = (partes: Record<string, number>): Record<string, number> => {
    if (empilharPor !== 'categoria') return partes
    const out: Record<string, number> = {}
    for (const [k, v] of Object.entries(partes)) out[chaveVisual(k)] = (out[chaveVisual(k)] ?? 0) + v
    return out
  }

  const linhas: Linha[] = grupos.map(g => ({ chave: g.chave, total: g.total, zero: 0, ...visuais(g.partes) }))
  const partesChaves = empilharPor
    ? (empilharPor === 'categoria' ? ordenarVisuais : (c: string[]) => c)([...new Set(grupos.flatMap(g => Object.keys(visuais(g.partes))))])
    : []
  const empilhado = partesChaves.length > 0
  // Cada barra ganha uma faixa do eixo X. Se o nome cabe em duas linhas nela, fica reto; senão gira e encurta.
  // Sem medida ainda (largura 0), vale a regra antiga: gira com mais de 4 barras.
  const [areaRef, largura] = useLargura()
  const faixa = largura > 0 ? (largura - 34) / Math.max(grupos.length, 1) : 0
  const girar = largura > 0 ? faixa < 78 : grupos.length > 4
  const maxLetras = Math.max(8, Math.floor((faixa - 6) / 6.6))
  const topoDaPilha = (linha: Linha) => [...partesChaves].reverse().find(k => Number(linha[k]) > 0)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={areaRef} className="min-h-0 flex-1" style={{ minHeight: 120 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={linhas} margin={{ top: 20, right: 4, bottom: 0, left: girar ? 22 : 0 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke="var(--line)" strokeWidth={1} />
            <XAxis dataKey="chave" tickLine={false} axisLine={{ stroke: 'var(--line-strong)' }} interval={0} height={girar ? 72 : 40} tick={<TickX girar={girar} maxLetras={maxLetras} {...(onOcultar ? { onOcultar } : {})} />} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={30} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: 'var(--line)', opacity: 0.45 }}
              wrapperStyle={{ outline: 'none', zIndex: 40 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const linha = payload[0].payload as Linha
                return (
                  <div className="min-w-[8rem] rounded-menu border border-line bg-surface px-3 py-2 text-[13px] text-ink shadow-pop">
                    <div className="flex items-center gap-2 font-semibold">
                      {!empilhado && agruparPor === 'categoria' && (
                        <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: corDaCategoria(linha.chave) }} />
                      )}
                      {linha.chave}
                    </div>
                    <div className="tabular mt-0.5 text-muted">{linha.total} {linha.total === 1 ? 'aula' : 'aulas'}</div>
                    {empilhado && (
                      <div className="mt-1.5 space-y-1 border-t border-line pt-1.5">
                        {partesChaves.filter(k => Number(linha[k]) > 0).map(k => (
                          <div key={k} className="tabular flex items-center justify-between gap-4 text-muted">
                            <span className="flex items-center gap-2">
                              <span className="inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: corDaParte(k, empilharPor, partesChaves.indexOf(k)) }} />
                              {k}
                            </span>
                            <span className="font-medium text-ink">{linha[k]}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              }}
            />
            {empilhado ? (
              partesChaves.map((k, i) => (
                <Bar
                  key={k} dataKey={k} stackId="pilha" maxBarSize={28} cursor="pointer"
                  fill={corDaParte(k, empilharPor, i)} stroke="var(--surface)" strokeWidth={1}
                  onClick={d => { const c = chaveClicada(d); if (c) onSelect?.(c, k) }}
                >
                  {/* o total aparece uma vez por barra, sobre o último segmento visível da pilha */}
                  <LabelList
                    dataKey={k}
                    content={p => {
                      const linha = linhas[Number(p.index)]
                      if (!linha || topoDaPilha(linha) !== k) return null
                      return (
                        <text x={Number(p.x) + Number(p.width) / 2} y={Number(p.y) - 6} textAnchor="middle" fill="var(--text-primary)" fontSize={13} fontWeight={600}>
                          {linha.total}
                        </text>
                      )
                    }}
                  />
                </Bar>
              ))
            ) : (
              <Bar dataKey="total" maxBarSize={28} radius={[4, 4, 0, 0]} cursor="pointer" onClick={d => { const c = chaveClicada(d); if (c) onSelect?.(c) }}>
                {linhas.map(l => (
                  <Cell key={l.chave} fill={agruparPor === 'categoria' ? corDaCategoria(l.chave) : 'var(--series-neutral)'} />
                ))}
                <LabelList dataKey="total" position="top" fill="var(--text-primary)" fontSize={13} fontWeight={600} />
              </Bar>
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {empilhado && partesChaves.length > 1 && (
        <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Legenda">
          {partesChaves.map((k, i) => (
            <li key={k} className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: corDaParte(k, empilharPor, i) }} />
              {k}
            </li>
          ))}
        </ul>
      )}
      <table className="sr-only">
        <caption>{titulo}</caption>
        <thead>
          <tr><th>Grupo</th><th>Total</th></tr>
        </thead>
        <tbody>
          {grupos.map(g => (
            <tr key={g.chave}><td>{g.chave}</td><td>{g.total}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
