# Painel de Reports de Plataforma — desenho

Data: 2026-12-04 · Status: aguardando aprovação

## Intenção e porquê
O time de Operações Audiovisuais acompanha reports de alunos (board monday "Report de Plataforma | Todas as BU's", 4.730 itens) e hoje usa um painel por BU dentro do monday (print do Sanarflix: "Painel de pendências e SLA"). Querem um painel único, **fora do monday**, com **filtro por BU**, em que cada gráfico tenha um **SLA em dias editável** (muda o número na hora) e em que **layout e valores de SLA fiquem salvos**. Mais tarde, hospedar no Lovable com sincronização real com o monday.

## Objetivos
1. Seletor de BU (coluna **Núcleo**: Pós, Fellow, Cetrus, Sanarflix; mais "Todas").
2. Widgets de gráfico, cada um com campo "há mais de (dias)" que recalcula na hora:
   - **Backlog pendente**: Etapa = Backlog, parado há mais de N dias (padrão 7).
   - **Fora do SLA de resolução**: reports ainda abertos (nem Concluído, nem Backlog, nem Sem resolução), mais antigos que N dias (padrão 15); barras por Etapa, empilhadas por Categoria.
   - **Um widget por Etapa/área** (Edição, Slides, Pedagógico etc.): total + barras por Categoria, cada um com seu SLA.
3. Layout editável: arrastar, redimensionar, criar, duplicar, editar, excluir gráfico, "Restaurar" padrão. Layout, filtros e SLAs salvos **por BU**.
4. Clicar numa barra abre a lista de reports daquela fatia, com link para o item no monday.

## Não-objetivos (v1)
Login/permissões; editar o monday a partir do painel; análises de reports concluídos (SLA médio, taxa de procedência); celular como alvo principal; tempo real.

## Anti-objetivos
- Vazar dado pessoal de aluno (nome, e-mail, telefone, ID do usuário e a Descrição em texto livre **não entram** no painel nem no arquivo de dados).
- Números diferentes dos do monday sem explicação.

## Restrições
- Hoje não há crédito no Lovable nem token do monday; o Supabase da conta só tem um projeto inativo de outro assunto. Nada disso bloqueia a v1.
- Stack compatível com o Lovable (Vite + React + TypeScript + Tailwind + shadcn/ui) para migrar depois via GitHub.

## Abordagens consideradas
1. **App + Supabase** (função sincroniza o monday, layout salvo no banco): é o destino final; precisa de projeto Supabase novo e token do monday.
2. **Mesmo app, dados em arquivo + layout no navegador**: funciona hoje; não atualiza sozinho e o layout não é compartilhado.
3. **Vibe dentro do monday**: descartada pelo usuário.

**Escolhida (pelo usuário): 2 agora, com camada de dados trocável para chegar na 1.**

## Desenho
**Camada de dados (um único ponto de troca).** Interface `DataSource` com `loadReports()`, `loadConfig(bu)`, `saveConfig(bu, config)`. v1: `SnapshotDataSource` lê `public/data/reports.json` e guarda config em `localStorage`. Depois: `SupabaseDataSource`.

**Atualização dos dados.** `scripts/sync-monday.mjs`: lê `MONDAY_API_TOKEN`, pagina o board pela API GraphQL, remove campos pessoais e grava `reports.json`. Na v1 o primeiro arquivo é gerado agora pelo conector do monday (mesmo formato), e o script fica pronto para quando houver token.

**Campos mantidos por report:** id, título, BU, Etapa, Substatus, Responsável, Data do Report, Data de Resolução, SLA (dias), Categoria, Categoria Revisada, Tipo de Retorno, Tipo de Recurso, Curso, Módulo, Professor, link do item no monday.

**Modelo de widget:** `{ id, título, filtros{etapas, substatus, responsáveis, tipoRecurso, excluirEtapas}, agrupar por (Categoria | Etapa | Responsável | Curso), empilhar por (opcional), slaDias, layout{x,y,w,h} }`. Config por BU = lista de widgets + versão do esquema.

**Regra de idade (minha decisão):** idade = hoje − Data do Report, em dias corridos. Widget "há mais de N dias" conta reports com idade > N; **N = 0 conta todos**. Categoria usada nos gráficos: **Categoria Revisada**, caindo para Categoria quando vazia.

**Widgets padrão por BU (minha decisão, editáveis no app):** todas as BUs recebem Backlog pendente + Fora do SLA; além deles, um widget por Etapa aberta que a BU realmente usa hoje:
- Sanarflix: Edição, Slides, Pedagógico, Em investigação
- Pós: Em análise, Aguardando Comunicação, Aguardando Coordenador, Aguardando regravação, Slides, Edição
- Fellow: Pedagógico
- Cetrus: só Backlog

**Visual:** segue o print (cartões brancos, número grande em azul, barras azul/vinho), com paleta de categorias consistente entre widgets e contraste conferido em claro/escuro. Textos em português.

**Verificação:** testes unitários das regras (idade, filtros, agrupamento) com Vitest; build; captura de tela com os dados reais do Sanarflix para conferir com o print (ex.: Slides = 15, Edição >15 dias = 3).

## Deixado para quem constrói
Biblioteca de gráficos e de grade arrastável, estrutura de pastas, detalhes de acessibilidade.

## Em aberto (não bloqueia a v1)
- O print mostra **Pedagógico = 28** para o Sanarflix, mas o board tem 9 Pedagógico do Sanarflix (o Fellow tem 29), e a etapa "Upload" não existe no board. Até confirmar, o padrão usa só o que existe no board.
- Quais Responsáveis/áreas cada BU quer como widget além dos padrão acima.
