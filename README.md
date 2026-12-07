# Painel de reports

Painel das pendências e SLAs do board **"Report de Plataforma | Todas as BU's"** (monday.com, board `8572666353`), com filtro por BU (Pós, Fellow, Cetrus, Sanarflix ou Todas).

Cada gráfico tem um campo **"Há mais de (dias)"** que recalcula na hora. O layout dos gráficos (posição, tamanho, filtros, SLA) é salvo por BU.

## Rodar

```bash
npm install
npm run dev
```

Abra o endereço que o Vite mostrar (normalmente http://localhost:5173).

Outros comandos:

```bash
npm test         # testes (Vitest)
npm run build    # checagem de tipos + build de produção em dist/
```

## Como usar

- **Trocar de BU:** botões no topo. O layout e os SLAs de cada BU são independentes.
- **SLA:** digite os dias no campo do cartão. Só aceita número inteiro (decimais são arredondados para baixo); valor inválido volta ao último válido ao sair do campo. **0 conta todos os reports**.
- **Mover/redimensionar:** arraste pelo título do cartão e puxe o canto. Fica salvo. Em telas com menos de 900px os cartões viram uma pilha (sem arrastar), na mesma ordem.
- **Menu `…` do cartão:** Editar, Duplicar, Excluir.
- **+ Novo gráfico:** cria um gráfico com filtros próprios (etapas, substatus, responsáveis, tipo de recurso, agrupar por, empilhar por).
- **Restaurar:** volta a BU atual para os gráficos padrão.
- **Clicar numa barra:** abre a lista de reports daquela fatia, com link para o item no monday.

### Regra de idade

Idade = hoje − "Data do Report", em dias corridos. O gráfico conta reports com idade **maior que** N dias. A categoria usada é a "Categoria Revisada"; se vazia, a "Categoria"; se também vazia, "Sem categoria".

## Atualizar os dados

Na v1 os dados vêm de `public/data/reports.json`, um retrato dos reports **em aberto** (Concluídos não entram). O arquivo não se atualiza sozinho.

Para atualizar com a API do monday:

```bash
MONDAY_API_TOKEN=seu_token npm run sync
```

O script (`scripts/sync-monday.ts`) pagina o board, descarta dados pessoais e regrava o arquivo. **Ele ainda não foi testado contra a API real** (não havia token). Rode uma vez e confira os totais com o board antes de confiar.

`npm run snapshot` gera o mesmo arquivo a partir de um JSON exportado pelo conector do monday (`scripts/build-snapshot.ts`).

### Privacidade

Nome, e-mail, telefone e ID do aluno e a descrição em texto livre **nunca** são lidos nem gravados: só colunas da lista em `src/data/columns.ts`. Do Responsável ficam só o nome e e-mails `@sanar.com`.

## Trocar para Supabase

Toda a leitura e gravação passa pela interface `DataSource` (`src/data/dataSource.ts`). Hoje a implementação é `SnapshotDataSource` (arquivo JSON + `localStorage`). Para compartilhar layout entre pessoas e atualizar os dados sozinho, implemente `SupabaseDataSource` com os mesmos três métodos (`loadReports`, `loadConfig`, `saveConfig`) e troque a instância em `src/App.tsx`.

## Publicar no Lovable

O projeto usa Vite + React + TypeScript + Tailwind, compatível com o Lovable. Suba o repositório no GitHub e importe no Lovable. Para ter dados vivos lá, faça antes o passo do Supabase.

## Limitações da v1

- O layout fica **no navegador** de cada pessoa (`localStorage`); não é compartilhado.
- Os dados são um arquivo estático e não se atualizam sozinhos.
- O `sync-monday` não foi testado com a API real.
- Reports concluídos não entram (sem SLA médio ou taxa de procedência).
- Sem login nem permissões.
- Categorias com grafia diferente no board (ex.: "Título" e "Titulo") aparecem separadas.
- Rótulos longos no eixo X são encurtados; o nome completo aparece no tooltip.
