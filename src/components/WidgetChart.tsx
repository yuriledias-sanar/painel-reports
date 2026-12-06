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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1" style={{ minHeight: 120 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={linhas} margin={{ top: 18, right: 8, bottom: 0, left: -18 }} barCategoryGap="30%">
            <CartesianGrid vertical={false} stroke="var(--line)" strokeWidth={1} />
            <XAxis dataKey="chave" tickLine={false} axisLine={{ stroke: 'var(--line)' }} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} tickFormatter={(v: string) => encurtar(v)} interval={0} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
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
              <>
                {partesChaves.map((k, i) => (
                  <Bar
                    key={k} dataKey={k} stackId="pilha" maxBarSize={24} cursor="pointer"
                    fill={corDaParte(k, empilharPor, i)} stroke="var(--surface)" strokeWidth={1}
                    onClick={d => { const c = chaveClicada(d); if (c) onSelect?.(c, k) }}
                  />
                ))}
                {/* barra de altura zero no topo da pilha, só para posicionar o total */}
                <Bar dataKey="zero" stackId="pilha" fill="none" isAnimationActive={false} legendType="none">
                  <LabelList dataKey="total" position="top" fill="var(--text-primary)" fontSize={12} />
                </Bar>
              </>
            ) : (
              <Bar dataKey="total" maxBarSize={24} radius={[4, 4, 0, 0]} cursor="pointer" onClick={d => { const c = chaveClicada(d); if (c) onSelect?.(c) }}>
                {linhas.map(l => (
                  <Cell key={l.chave} fill={agruparPor === 'categoria' ? corDaCategoria(l.chave) : 'var(--series-neutral)'} />
                ))}
                <LabelList dataKey="total" position="top" fill="var(--text-primary)" fontSize={12} />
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
