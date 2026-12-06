# Painel de Reports de Plataforma — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Painel web com filtro por BU e widgets de gráfico com SLA em dias editável, layout e SLAs salvos por BU, lendo reports do board monday 8572666353.

**Architecture:** SPA Vite + React + TS. Regras de negócio puras em `src/domain` (testadas com Vitest). Acesso a dados atrás da interface `DataSource` (v1: arquivo JSON + `localStorage`; depois Supabase). Script de sincronização com o monday remove dados pessoais antes de gravar.

**Tech Stack:** Vite, React 18, TypeScript, Tailwind CSS 3, Recharts, react-grid-layout, Vitest + Testing Library, tsx (scripts), Playwright (já instalado no ambiente; só para verificação).

**Spec:** `docs/superpowers/specs/2026-12-04-painel-reports-design.md`

## Global Constraints

- Textos da interface em português do Brasil; BUs exatamente: `Pós`, `Fellow`, `Cetrus`, `Sanarflix`, mais `Todas`.
- Nenhum dado pessoal de aluno em código, JSON ou tela: nome, e-mail, telefone, Id do Usuário, Descrição **não são lidos**.
- Idade do report = hoje − Data do Report em dias corridos; widget "há mais de N dias" conta idade **> N**; **N = 0 conta todos** (inclusive sem data).
- Categoria usada nos gráficos = Categoria Revisada; se vazia, Categoria original; se ambas vazias, `Sem categoria`.
- "Fora do SLA de resolução" exclui as Etapas `Concluído`, `Backlog`, `Sem resolução`; SLA padrão 15. "Backlog pendente": Etapa `Backlog`, SLA padrão 7.
- Código compatível com Lovable: Vite + React + TS + Tailwind 3; `src/components/ui` e helper `cn` no estilo shadcn; sem dependência de Node-only no front.
- Todo o código fica em `/home/user/painel-reports`.

## Review Focus

1. Data do Report vazia ou no futuro: vazia só entra com N=0; futura vira idade 0 (nunca negativa).
2. Categoria vazia → `Sem categoria`; Responsável vazio → `Sem responsável`; Responsável com vários nomes conta o report uma vez em cada pessoa; e-mails que não sejam `@sanar.com` são descartados.
3. `localStorage` indisponível, JSON corrompido ou versão antiga: cai para o padrão sem quebrar a tela.
4. Campo de SLA vazio, negativo, decimal ou texto: mantém o último valor válido (inteiro ≥ 0).
5. BU sem nenhum report aberto (ex.: Cetrus só tem Backlog) ou Etapa nova criada no monday: mostra estado vazio legível; "Fora do SLA" inclui a Etapa nova automaticamente.

---

## Estrutura de arquivos

```
package.json, vite.config.ts, tsconfig*.json, tailwind.config.js, postcss.config.js, index.html
public/data/reports.json            # snapshot (sem dados pessoais)
scripts/sync-monday.ts              # API GraphQL do monday -> reports.json
scripts/build-snapshot.ts           # JSON bruto (formato do conector MCP) -> reports.json
src/domain/types.ts                 # tipos compartilhados
src/domain/reports.ts               # ageInDays, filterReports, groupCounts
src/domain/defaults.ts              # defaultConfig(bu)
src/data/columns.ts                 # ids de coluna do board
src/data/transform.ts               # toReport (remove dados pessoais)
src/data/dataSource.ts              # interface DataSource
src/data/snapshotDataSource.ts      # v1: JSON + localStorage
src/components/ui/                  # button, input, dialog, select (estilo shadcn)
src/components/BuSelector.tsx
src/components/Dashboard.tsx        # grid arrastável
src/components/WidgetCard.tsx       # título, número, SLA, gráfico, menu
src/components/WidgetChart.tsx      # barras empilhadas (Recharts)
src/components/DrillDown.tsx        # lista de reports da fatia clicada
src/components/WidgetEditor.tsx     # novo gráfico / editar
src/App.tsx
tests/                              # espelha src/
```

---

### Task 1: Scaffold do projeto

**Files:** Create todos os arquivos de configuração acima; `src/main.tsx`, `src/App.tsx` (placeholder), `src/lib/utils.ts` (`cn`), `.gitignore`.

**Interfaces:**
- Produces: scripts npm `dev`, `build`, `test` (vitest run), `sync` (tsx scripts/sync-monday.ts), `snapshot` (tsx scripts/build-snapshot.ts).

- [ ] **Step 1:** Em `/home/user/painel-reports`, `git init` e criar o app Vite React-TS; instalar `recharts react-grid-layout clsx tailwind-merge` e dev `tailwindcss@3 postcss autoprefixer vitest jsdom @testing-library/react @testing-library/jest-dom @types/react-grid-layout tsx`.
- [ ] **Step 2:** Configurar Tailwind 3, Vitest (`environment: 'jsdom'`, `globals: true`, setup com jest-dom) e `cn` em `src/lib/utils.ts`.
- [ ] **Step 3:** Teste de fumaça `tests/smoke.test.tsx`: renderiza `<App />` e espera `screen.getByText('Painel de reports')`.
- [ ] **Step 4:** Rodar `npm test` — Expected: PASS; `npm run build` — Expected: sai com código 0.
- [ ] **Step 5:** Commit `chore: scaffold painel-reports`.

---

### Task 2: Regras de domínio (puras)

**Files:** Create `src/domain/types.ts`, `src/domain/reports.ts`, `src/domain/defaults.ts`; Test `tests/domain/reports.test.ts`, `tests/domain/defaults.test.ts`.

**Interfaces — Produces (types.ts):**
```ts
export type BU = 'Pós' | 'Fellow' | 'Cetrus' | 'Sanarflix';
export type BUFilter = BU | 'Todas';
export type GroupBy = 'categoria' | 'etapa' | 'responsavel' | 'curso';
export interface Report {
  id: string; titulo: string; bu: BU; etapa: string; substatus: string | null;
  responsaveis: string[]; dataReport: string | null; dataResolucao: string | null; // 'YYYY-MM-DD'
  categoria: string; categoriaOriginal: string; tipoRetorno: string | null;
  tipoRecurso: string | null; curso: string | null; modulo: string | null;
  professor: string | null; url: string; // link do item no monday
}
export interface WidgetFilters {
  etapas?: string[]; excluirEtapas?: string[]; substatus?: string[];
  responsaveis?: string[]; tipoRecurso?: string[];
}
export interface Widget {
  id: string; titulo: string; filtros: WidgetFilters;
  agruparPor: GroupBy; empilharPor?: GroupBy; slaDias: number;
  layout: { x: number; y: number; w: number; h: number };
}
export interface BUConfig { versao: 1; widgets: Widget[] }
export interface GroupCount { chave: string; total: number; partes: Record<string, number> }
```
**Produces (reports.ts / defaults.ts):**
```ts
ageInDays(dataReport: string | null, hoje: Date): number | null
filterReports(reports: Report[], widget: Widget, hoje: Date): Report[]
groupCounts(reports: Report[], agruparPor: GroupBy, empilharPor?: GroupBy): GroupCount[] // ordenado por total desc, depois chave
defaultConfig(bu: BUFilter): BUConfig
```

- [ ] **Step 1: Testes que falham** (`hoje = new Date('2026-12-04T12:00:00')`):
  - `ageInDays('2026-11-19', hoje)` = 15; `('2026-12-04')` = 0; `('2026-12-10')` = 0 (futuro); `(null)` = null.
  - `filterReports` com `slaDias: 15, filtros.etapas:['Edição']` sobre reports de Edição datados 2026-11-07, 2026-11-08, 2026-11-08 e 2026-11-22 → 3 itens (os dois primeiros grupos; o de 11-22 tem idade 12).
  - `slaDias: 0` devolve todos os que casam o filtro, inclusive `dataReport: null`; `slaDias: 7` exclui `dataReport: null`.
  - `excluirEtapas: ['Concluído','Backlog','Sem resolução']` mantém uma Etapa inédita `Revisão final`.
  - `groupCounts(..., 'categoria')` com categoria `''` → chave `Sem categoria`; `groupCounts(..., 'responsavel')` com `responsaveis: ['Ana','Bia']` conta o report em Ana e em Bia, e com `[]` em `Sem responsável`; com `empilharPor:'categoria'`, `partes` soma igual a `total`.
  - `defaultConfig('Sanarflix').widgets.map(w => w.titulo)` = `['Backlog pendente','Fora do SLA de resolução','Edição','Slides','Pedagógico','Em investigação']`; SLAs `7, 15, 15, 7, 0, 15`; `defaultConfig('Pós')` tem 6 widgets de Etapa (Em análise, Aguardando Comunicação, Aguardando Coordenador, Aguardando regravação, Slides, Edição) além dos 2 gerais; `defaultConfig('Fellow')` 1 de Etapa (Pedagógico); `defaultConfig('Cetrus')` e `defaultConfig('Todas')` só os 2 gerais. Ids de widget únicos dentro de cada config.
- [ ] **Step 2:** `npx vitest run tests/domain` — Expected: FAIL (módulos inexistentes).
- [ ] **Step 3:** Implementar as quatro funções. Dias corridos por diferença de datas em UTC (evita erro de fuso/horário de verão); `filterReports` aplica `etapas`/`excluirEtapas`/`substatus`/`responsaveis`/`tipoRecurso` e depois idade (`> slaDias`, com `slaDias = 0` sem filtro de idade). `defaultConfig`: widgets gerais no topo (layout 6×4 lado a lado), widgets de Etapa em linhas de 3 colunas; Backlog pendente tem `agruparPor:'categoria'`, Fora do SLA `agruparPor:'etapa', empilharPor:'categoria'`, os de Etapa `agruparPor:'categoria'`.
- [ ] **Step 4:** `npx vitest run tests/domain` — Expected: PASS.
- [ ] **Step 5:** Commit `feat: regras de dominio (idade, filtros, agrupamento, padroes)`.

---

### Task 3: Transformação do board em `Report` (sem dados pessoais)

**Files:** Create `src/data/columns.ts`, `src/data/transform.ts`; Test `tests/data/transform.test.ts`.

**Interfaces:**
- Consumes: `Report`, `BU` de `src/domain/types`.
- Produces:
```ts
export const COL = { etapa:'color_mknx8p3k', substatus:'color_mm9n7z8t', responsavel:'multiple_person_mknh5fvb',
  dataReport:'date_mknhbg42', dataResolucao:'date_mm9n2m9v', categoria:'text_mknhjtt', categoriaRevisada:'text_mm9nm0rv',
  tipoRetorno:'color_mm89v79r', tipoRecurso:'text_mknh76s0', curso:'text_mknzey4h', modulo:'text_mknzysrm',
  professor:'text_mm86477m', nucleo:'dropdown_mm9n5zgw' } as const
export interface RawItem { id: string; name: string; url: string; columns: Record<string, string | null> }
export function toReport(item: RawItem): Report | null   // null se Núcleo ausente/desconhecido
```

- [ ] **Step 1: Testes que falham:**
  - Item com `columns[COL.nucleo]='Pós'`, `categoriaRevisada='Conteúdo'`, `categoria='Slides'` → `categoria==='Conteúdo'`, `categoriaOriginal==='Slides'`; com revisada vazia → usa a original.
  - `columns[COL.responsavel]='Fernanda Araujo dos santos, alexandre.camara@usp.br, gustavo.almeida@sanar.com'` → `['Fernanda Araujo dos santos','gustavo.almeida@sanar.com']`.
  - Núcleo `''` ou desconhecido → `null`.
  - O objeto devolvido não tem chaves `nome`, `email`, `telefone`, `idUsuario`, `descricao`, mesmo que `columns` as traga (usar ids `text_mknzrrv9`, `text_mknzzs43`, `text_mknzvvds`, `text_mknh1sr4`, `long_text_mknkpv4s`).
  - `id` e `url` preservados; `dataReport` `'2026-11-07'` mantida; valores `''` viram `null` em campos opcionais.
- [ ] **Step 2:** `npx vitest run tests/data/transform.test.ts` — Expected: FAIL.
- [ ] **Step 3:** Implementar `toReport` lendo **somente** as colunas de `COL` (lista branca). Responsáveis: separar por vírgula, remover vazios, descartar item que contenha `@` e não termine em `@sanar.com`.
- [ ] **Step 4:** Mesmo comando — Expected: PASS.
- [ ] **Step 5:** Commit `feat: transformacao do board sem dados pessoais`.

---

### Task 4: Camada de dados e persistência de configuração

**Files:** Create `src/data/dataSource.ts`, `src/data/snapshotDataSource.ts`; Test `tests/data/snapshotDataSource.test.ts`.

**Interfaces:**
- Consumes: `Report`, `BUFilter`, `BUConfig`, `defaultConfig`.
- Produces:
```ts
export interface DataSource {
  loadReports(): Promise<Report[]>
  loadConfig(bu: BUFilter): Promise<BUConfig>      // nunca lança; devolve padrão se não houver/estiver inválido
  saveConfig(bu: BUFilter, config: BUConfig): Promise<void>
  resetConfig(bu: BUFilter): Promise<BUConfig>     // apaga o salvo e devolve o padrão
}
export class SnapshotDataSource implements DataSource { constructor(opts?: { url?: string; storage?: Storage }) }
```
Chave de armazenamento: `painel-reports:config:v1:<bu>`.

- [ ] **Step 1: Testes que falham** (Storage em memória injetado):
  - `saveConfig` depois `loadConfig` devolve o mesmo objeto; configs de BUs diferentes não se misturam.
  - Sem nada salvo → `defaultConfig(bu)`.
  - Valor salvo `'{quebrado'`, ou com `versao: 99`, ou com `widgets` que não é array → `defaultConfig(bu)` (sem lançar).
  - `Storage` cujo `getItem`/`setItem` lançam exceção → `loadConfig` devolve padrão e `saveConfig` resolve sem lançar.
  - `resetConfig` remove o salvo e devolve o padrão.
  - `loadReports` com `fetch` simulado devolvendo `{ geradoEm, reports:[...] }` → devolve o array `reports`.
- [ ] **Step 2:** `npx vitest run tests/data/snapshotDataSource.test.ts` — Expected: FAIL.
- [ ] **Step 3:** Implementar validando o formato do config lido (versão e widgets com `id`, `titulo`, `slaDias` numérico, `layout`) antes de aceitar; `loadReports` faz `fetch(url ?? import.meta.env.BASE_URL + 'data/reports.json')`.
- [ ] **Step 4:** Mesmo comando — Expected: PASS.
- [ ] **Step 5:** Commit `feat: DataSource com snapshot e persistencia resiliente`.

---

### Task 5: Scripts de dados e primeiro snapshot

**Files:** Create `scripts/sync-monday.ts`, `scripts/build-snapshot.ts`, `public/data/reports.json`; Test `tests/data/snapshotFile.test.ts`.

**Interfaces:**
- Consumes: `toReport`, `COL`, `RawItem`.
- Produces: arquivo `public/data/reports.json` no formato `{ geradoEm: string; fonte: string; reports: Report[] }`.

- [ ] **Step 1: Teste que falha** `tests/data/snapshotFile.test.ts`, lendo `public/data/reports.json`: não vazio; todo report tem `bu` válida; **nenhum** valor de e-mail fora de `@sanar.com`, nenhuma chave de dado pessoal (`nome`, `email`, `telefone`, `descricao`); nenhum report com Etapa `Concluído`; contagem por BU+Etapa bate com o board em 2026-12-04 para Sanarflix (`Slides` 15, `Edição` 6, `Pedagógico` 9, `Em investigação` 7, `Backlog` 12).
- [ ] **Step 2:** Rodar — Expected: FAIL (arquivo inexistente).
- [ ] **Step 3: `scripts/sync-monday.ts`:** lê `MONDAY_API_TOKEN`, consulta `items_page` do board `8572666353` com cursor, pedindo apenas as colunas de `COL`; filtra Etapa ≠ Concluído (flag `--todos` inclui concluídos); normaliza cada item para `RawItem` e grava o arquivo. Sem token: sai com mensagem clara, código 1.
- [ ] **Step 4: `scripts/build-snapshot.ts`:** recebe caminho de um JSON bruto no formato devolvido pelo conector do monday (`items[].column_values` já como dicionário por id) e grava o mesmo arquivo. Gerar o bruto com um subagente: paginar `get_board_items_page` (board 8572666353, `limit` 500, `includeColumns`, `includeGroup:false`, `columnIds` = valores de `COL`, filtro `color_mknx8p3k not_any_of [1]`) até `has_more` falso e salvar as páginas em `/tmp/.../raw/` **sem trazer o conteúdo para a conversa principal** (esperado ≈ 580 itens; a conferência por BU/Etapa é o teste do Step 1). Rodar `npm run snapshot -- <caminho>`.
- [ ] **Step 5:** `npx vitest run tests/data/snapshotFile.test.ts` — Expected: PASS. Se a contagem divergir do board, investigar a paginação antes de seguir.
- [ ] **Step 6:** Commit `feat: scripts de sincronizacao e snapshot inicial`.

---

### Task 6: Painel — seletor de BU, widgets, SLA editável e gráfico

**Files:** Create `src/components/ui/*`, `BuSelector.tsx`, `WidgetCard.tsx`, `WidgetChart.tsx`, `Dashboard.tsx` (grade fixa por enquanto); Modify `src/App.tsx`; Test `tests/components/WidgetCard.test.tsx`, `tests/components/App.test.tsx`.

**Interfaces:**
- Consumes: `DataSource`, `filterReports`, `groupCounts`, `defaultConfig`.
- Produces:
```ts
<WidgetCard widget={Widget} reports={Report[]} hoje={Date}
  onChange={(w: Widget) => void} onSelectSlice={(chave: string, parte?: string) => void} />
<Dashboard config={BUConfig} reports={Report[]} onConfigChange={(c: BUConfig) => void} />
```
`App` recebe `dataSource` por prop (padrão `new SnapshotDataSource()`), guarda BU selecionada (`Sanarflix` por padrão) e config por BU.

- [ ] **Step 1: Testes que falham:**
  - `WidgetCard` com 4 reports de Edição (idades 27, 26, 26, 12) e `slaDias: 15` mostra o número `3` e a unidade `aulas`; ao digitar `30` no campo "Há mais de (dias)" chama `onChange` com `slaDias: 30` e (com `reports` recalculado pelo pai) o número vira `0` e aparece `Nenhuma aula nesse critério.`.
  - Digitar `''`, `-3`, `abc` não chama `onChange` com valor inválido (mantém o último válido); `2.7` vira `2`.
  - `App` com `DataSource` falso: trocar a BU no seletor para `Cetrus` mostra apenas os dois widgets gerais; `Sanarflix` mostra seis; nenhum texto de dado pessoal aparece.
  - Trocar de BU e voltar preserva o SLA alterado (chama `saveConfig` com a BU correta).
- [ ] **Step 2:** `npx vitest run tests/components` — Expected: FAIL.
- [ ] **Step 3:** Implementar. Cartão: título, subtítulo descrevendo filtros ("Etapa: Edição · criadas há mais de 15 dias"), número grande azul + "aulas", campo numérico de SLA, gráfico de barras (Recharts; `agruparPor` no eixo X, `empilharPor` em barras empilhadas, rótulo de valor no topo, paleta de categorias estável entre widgets, legenda quando empilhado), estado vazio, rodapé "Clique em uma coluna para ver as aulas." Visual do print: cartão branco, bordas suaves, número azul, barras azul/vinho. Persistir via `dataSource.saveConfig` ao mudar (debounce 300 ms).
- [ ] **Step 4:** Mesmo comando — Expected: PASS.
- [ ] **Step 5:** Commit `feat: painel com filtro de BU, widgets e SLA editavel`.

---

### Task 7: Layout editável, novo gráfico, restaurar e detalhe

**Files:** Create `DrillDown.tsx`, `WidgetEditor.tsx`; Modify `Dashboard.tsx`, `WidgetCard.tsx`, `App.tsx`; Test `tests/components/Dashboard.test.tsx`, `tests/components/WidgetEditor.test.tsx`, `tests/components/DrillDown.test.tsx`.

**Interfaces:**
- Consumes: componentes da Task 6.
- Produces:
```ts
<DrillDown reports={Report[]} hoje={Date} titulo={string} onClose={() => void} />   // tabela: título, curso, responsável, data, dias, link "Abrir no monday"
<WidgetEditor open={boolean} widget={Widget | null} etapasDisponiveis={string[]}
  onSave={(w: Widget) => void} onClose={() => void} />
```
Menu de cada cartão: Editar, Duplicar, Excluir. Cabeçalho do painel: botões "Restaurar" e "+ Novo gráfico".

- [ ] **Step 1: Testes que falham:**
  - `Dashboard` renderiza a grade com `react-grid-layout`; simular `onLayoutChange` com novas posições chama `onConfigChange` com os `layout` atualizados de cada widget (mesmos ids).
  - "Duplicar" cria widget com novo id e título `"<título> (cópia)"`; "Excluir" remove só aquele widget.
  - `WidgetEditor`: lista de Etapas vem de `etapasDisponiveis` (derivadas dos reports da BU); salvar sem título é bloqueado; salvar devolve `Widget` com os filtros escolhidos e `slaDias` ≥ 0.
  - "Restaurar" pede confirmação e chama `dataSource.resetConfig(bu)`; cancelar não altera nada.
  - Clicar numa barra abre `DrillDown` apenas com os reports daquela fatia (e daquela parte, se empilhado), com link `href` igual ao `url` do report e `target="_blank"` com `rel="noopener noreferrer"`; reports sem data mostram `—` em Data/Dias.
- [ ] **Step 2:** `npx vitest run tests/components` — Expected: FAIL nos novos.
- [ ] **Step 3:** Implementar. Arrastar pelo cabeçalho do cartão e redimensionar pelo canto (como no print); `onLayoutChange` ignora a chamada inicial idêntica ao estado atual (evita salvar em loop). `etapasDisponiveis` = Etapas distintas dos reports da BU em uso (ou de todas, em `Todas`).
- [ ] **Step 4:** `npm test` — Expected: todos PASS.
- [ ] **Step 5:** Commit `feat: layout editavel, novo grafico, restaurar e detalhe`.

---

### Task 8: Verificação contra o board e documentação

**Files:** Create `README.md`, `scripts/verify-screenshot.mjs` (Playwright; fora do build).

- [ ] **Step 1:** `npm run build` — Expected: código 0, sem erros de tipo.
- [ ] **Step 2:** Subir `npm run dev -- --host` em segundo plano; com Playwright (`chromium.launch()` sem opções, `deviceScaleFactor: 2`) abrir o painel na BU Sanarflix e conferir no DOM: número do widget **Slides** (SLA 7) = `15`; **Edição** (SLA 15) = `3`; **Backlog pendente** (SLA 7) = `0`; **Pedagógico** (SLA 0) = `9`. Trocar para cada BU e confirmar que a tela carrega sem erro no console. Salvar capturas de tela de Sanarflix e Pós em `/home/user/painel-reports/docs/screenshots/`.
- [ ] **Step 3:** Mudar o SLA de um widget, recarregar a página e confirmar que o valor persistiu; arrastar um cartão, recarregar, confirmar a posição.
- [ ] **Step 4:** `README.md` (português): como rodar (`npm i`, `npm run dev`), como atualizar dados (`MONDAY_API_TOKEN=... npm run sync`), como trocar para Supabase (implementar `DataSource`), como publicar via GitHub → Lovable, e a lista de limitações da v1 (layout só no navegador; dados em arquivo).
- [ ] **Step 5:** Commit `docs: README e verificacao`.

---

## Auto-revisão

- **Cobertura da spec:** BU + Todas (T2, T6); widgets Backlog/Fora do SLA/Etapa com SLA editável (T2, T6); layout editável e salvo por BU, criar/duplicar/excluir/restaurar (T4, T7); detalhe por barra (T7); camada de dados trocável e script de sincronização (T4, T5); privacidade (T3, T5); verificação contra números do print (T8). Padrões por BU e regras de idade/categoria estão nas Global Constraints e em T2.
- **Consistência de tipos:** `Report`, `Widget`, `BUConfig`, `DataSource`, `RawItem` e as assinaturas de `filterReports`/`groupCounts`/`defaultConfig` são definidos em T2–T4 e usados com os mesmos nomes em T5–T7.
- **Decisões minhas fora da spec:** snapshot inicial só com reports abertos (por volume); SLA padrão dos widgets de Etapa do Sanarflix (Slides 7, Pedagógico 0, demais 15) tirado do print; e-mails só `@sanar.com` mantidos em Responsável.
