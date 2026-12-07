import { useState } from 'react'
import type { GroupBy, Widget, WidgetFilters } from '../domain/types'
import { botao, botaoPrimario, Modal } from './ui/modal'

interface Props {
  open: boolean
  widget: Widget | null
  etapasDisponiveis: string[]
  responsaveisDisponiveis: string[]
  onSave: (w: Widget) => void
  onClose: () => void
}

const AGRUPAMENTOS: { valor: GroupBy; rotulo: string }[] = [
  { valor: 'categoria', rotulo: 'Categoria' },
  { valor: 'etapa', rotulo: 'Etapa' },
  { valor: 'responsavel', rotulo: 'Responsável' },
  { valor: 'curso', rotulo: 'Curso' },
]

const LAYOUT_NOVO = { x: 0, y: 0, w: 4, h: 4 }
const entrada = 'field'
const grupo = 'max-h-36 space-y-0.5 overflow-auto rounded-ctl border border-line-strong bg-surface p-1.5'
const opcao = 'flex min-h-8 cursor-pointer items-center gap-2.5 rounded-ctl px-2 transition-colors hover:bg-surface-2'

function uniao(a: string[], b: string[]): string[] {
  return [...a, ...b.filter(x => !a.includes(x))]
}

function Formulario({ widget, etapasDisponiveis, responsaveisDisponiveis, onSave, onClose }: Omit<Props, 'open'>) {
  const f = widget?.filtros ?? {}
  const [titulo, setTitulo] = useState(widget?.titulo ?? '')
  const [excluir, setExcluir] = useState(Boolean(f.excluirEtapas?.length))
  const [etapasSel, setEtapasSel] = useState<string[]>(f.excluirEtapas?.length ? f.excluirEtapas : f.etapas ?? [])
  const [respSel, setRespSel] = useState<string[]>(f.responsaveis ?? [])
  const [agruparPor, setAgruparPor] = useState<GroupBy>(widget?.agruparPor ?? 'categoria')
  const [empilharPor, setEmpilharPor] = useState<GroupBy | ''>(widget?.empilharPor ?? '')
  const [sla, setSla] = useState(String(widget?.slaDias ?? 15))
  const [erro, setErro] = useState<{ titulo?: string; sla?: string }>({})

  const opcoesEtapas = uniao(etapasDisponiveis, etapasSel)
  const opcoesResp = uniao(responsaveisDisponiveis, respSel)
  const alternar = (lista: string[], v: string) => (lista.includes(v) ? lista.filter(x => x !== v) : [...lista, v])

  function salvar() {
    const e: { titulo?: string; sla?: string } = {}
    if (!titulo.trim()) e.titulo = 'Informe um título.'
    if (!/^\d+$/.test(sla.trim())) e.sla = 'Informe um número inteiro de dias, 0 ou mais.'
    setErro(e)
    if (e.titulo || e.sla) return

    // Preserva filtros que este formulário não edita (substatus, tipo de recurso).
    const { etapas: _e, excluirEtapas: _x, responsaveis: _r, ...resto } = f
    const filtros: WidgetFilters = { ...resto }
    const ordenadas = opcoesEtapas.filter(x => etapasSel.includes(x))
    if (ordenadas.length) filtros[excluir ? 'excluirEtapas' : 'etapas'] = ordenadas
    const resp = opcoesResp.filter(x => respSel.includes(x))
    if (resp.length) filtros.responsaveis = resp

    onSave({
      id: widget?.id ?? '',
      titulo: titulo.trim(),
      filtros,
      agruparPor,
      ...(empilharPor ? { empilharPor } : {}),
      slaDias: Number(sla.trim()),
      layout: widget?.layout ?? LAYOUT_NOVO,
    })
  }

  return (
    <Modal titulo={widget ? 'Editar gráfico' : 'Novo gráfico'} onClose={onClose}>
      <h2 className="mb-4 text-lg font-semibold">{widget ? 'Editar gráfico' : 'Novo gráfico'}</h2>
      <div className="space-y-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Título
          <input className={entrada} value={titulo} aria-invalid={Boolean(erro.titulo)} onChange={e => setTitulo(e.target.value)} />
          {erro.titulo && <span className="text-[13px] font-normal text-danger">{erro.titulo}</span>}
        </label>

        <fieldset className="text-sm">
          <legend className="mb-1.5 font-medium">Etapas</legend>
          <div className={grupo}>
            {opcoesEtapas.map(e => (
              <label key={e} className={opcao}>
                <input type="checkbox" checked={etapasSel.includes(e)} onChange={() => setEtapasSel(alternar(etapasSel, e))} />
                {e}
              </label>
            ))}
          </div>
          <label className="mt-2 flex items-center gap-2.5 text-[13px] text-muted">
            <input type="checkbox" checked={excluir} onChange={e => setExcluir(e.target.checked)} />
            Excluir as etapas marcadas
          </label>
        </fieldset>

        <fieldset className="text-sm">
          <legend className="mb-1.5 font-medium">Responsáveis</legend>
          <div className={grupo}>
            {opcoesResp.length === 0 && <span className="px-2 py-1 text-[13px] text-muted">Nenhum responsável nos dados desta BU.</span>}
            {opcoesResp.map(r => (
              <label key={r} className={opcao}>
                <input type="checkbox" checked={respSel.includes(r)} onChange={() => setRespSel(alternar(respSel, r))} />
                {r}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 font-medium">
            Agrupar por
            <select className={entrada} value={agruparPor} onChange={e => setAgruparPor(e.target.value as GroupBy)}>
              {AGRUPAMENTOS.map(a => <option key={a.valor} value={a.valor}>{a.rotulo}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 font-medium">
            Empilhar por
            <select className={entrada} value={empilharPor} onChange={e => setEmpilharPor(e.target.value as GroupBy | '')}>
              <option value="">Não empilhar</option>
              {AGRUPAMENTOS.map(a => <option key={a.valor} value={a.valor}>{a.rotulo}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 font-medium">
            SLA (dias)
            <input className={entrada} inputMode="numeric" value={sla} aria-invalid={Boolean(erro.sla)} onChange={e => setSla(e.target.value)} />
          </label>
        </div>
        {erro.sla && <p className="text-[13px] text-danger">{erro.sla}</p>}
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className={botao} onClick={onClose}>Cancelar</button>
        <button type="button" className={botaoPrimario} onClick={salvar}>Salvar</button>
      </div>
    </Modal>
  )
}

export function WidgetEditor(props: Props) {
  if (!props.open) return null
  const { open: _open, ...resto } = props
  return <Formulario key={props.widget?.id ?? 'novo'} {...resto} />
}
