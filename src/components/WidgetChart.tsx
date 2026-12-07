import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { GroupBy, GroupCount } from '../domain/types'
import { chaveVisual, corDaCategoria, ordenarVisuais } from '../lib/palette'

interface Props {
  grupos: GroupCount[]
  agruparPor: GroupBy
  empilharPor?: GroupBy
  titulo: string
  onSelect?: (chave: string, parte?: string) => void
}

type Linha = { chave: string; total: number; zero: number } & Record<string, number | string>

function corDaParte(chave: string, empilharPor: GroupBy | undefined, indice: number): string {
  if (empilharPor === 'categoria') return corDaCategoria(chave)
  return indice < 7 ? `var(--series-${indice + 1})` : 'var(--series-other)'
}

function encurtar(texto: string, max = 16): string {
  return texto.length > max ? `${texto.slice(0, max - 1)}…` : texto
}

/** Nome da barra no eixo X: curto, e girado quando há muitas barras (não se sobrepõe em cartões estreitos). */
function TickX({ x, y, payload, girar }: { x?: number; y?: number; payload?: { value: string }; girar: boolean }) {
  const px = Number(x)
  const py = Number(y) + 12
  return (
    <text
      x={px} y={py} fill="var(--text-secondary)" fontSize={12}
      textAnchor={girar ? 'end' : 'middle'} transform={girar ? `rotate(-35 ${px} ${py})` : undefined}
    >
      {encurtar(String(payload?.value ?? ''), girar ? 16 : 16)}
    </text>
  )
}

function chaveClicada(d: unknown): string | undefined {
  const x = d as { payload?: { chave?: string }; chave?: string } | undefined
  return x?.payload?.chave ?? x?.chave
}

export function WidgetChart({ grupos, agruparPor, empilharPor, titulo, onSelect }: Props) {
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
  // Muitas barras: nomes girados e mais curtos, para não se sobreporem em cartões estreitos.
  const girar = grupos.length > 4
  const topoDaPilha = (linha: Linha) => [...partesChaves].reverse().find(k => Number(linha[k]) > 0)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1" style={{ minHeight: 120 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={linhas} margin={{ top: 18, right: 8, bottom: 0, left: girar ? 22 : -18 }} barCategoryGap="30%">
            <CartesianGrid vertical={false} stroke="var(--line)" strokeWidth={1} />
            <XAxis dataKey="chave" tickLine={false} axisLine={{ stroke: 'var(--line)' }} interval={0} height={girar ? 68 : 30} tick={<TickX girar={girar} />} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: 'var(--line)', opacity: 0.45 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const linha = payload[0].payload as Linha
                return (
                  <div className="rounded-md border border-line bg-surface px-3 py-2 text-xs text-ink shadow">
                    <div className="font-semibold">{linha.chave}</div>
                    <div>{linha.total} {linha.total === 1 ? 'aula' : 'aulas'}</div>
                    {empilhado && partesChaves.filter(k => Number(linha[k]) > 0).map(k => (
                      <div key={k} className="flex items-center gap-1.5 text-muted">
                        <span className="inline-block h-2 w-2 rounded-sm" style={{ background: corDaParte(k, empilharPor, partesChaves.indexOf(k)) }} />
                        {k}: {linha[k]}
                      </div>
                    ))}
                  </div>
                )
              }}
            />
            {empilhado ? (
              partesChaves.map((k, i) => (
                <Bar
                  key={k} dataKey={k} stackId="pilha" maxBarSize={24} cursor="pointer"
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
                        <text x={Number(p.x) + Number(p.width) / 2} y={Number(p.y) - 6} textAnchor="middle" fill="var(--text-primary)" fontSize={13}>
                          {linha.total}
                        </text>
                      )
                    }}
                  />
                </Bar>
              ))
            ) : (
              <Bar dataKey="total" maxBarSize={24} radius={[4, 4, 0, 0]} cursor="pointer" onClick={d => { const c = chaveClicada(d); if (c) onSelect?.(c) }}>
                {linhas.map(l => (
                  <Cell key={l.chave} fill={agruparPor === 'categoria' ? corDaCategoria(l.chave) : 'var(--series-neutral)'} />
                ))}
                <LabelList dataKey="total" position="top" fill="var(--text-primary)" fontSize={13} />
              </Bar>
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {empilhado && partesChaves.length > 1 && (
        <ul className="mt-1 flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-muted" aria-label="Legenda">
          {partesChaves.map((k, i) => (
            <li key={k} className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: corDaParte(k, empilharPor, i) }} />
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
