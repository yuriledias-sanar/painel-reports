// Função pública `reports`: consulta o board no monday e devolve os reports abertos (sem dados pessoais).
// Secret necessário: MONDAY_API_TOKEN (Dashboard > Edge Functions > Secrets). Lógica em handler.ts.
import { buscarItens, paraReports } from '../../../src/data/mondayApi.ts'
import { criarHandler } from './handler.ts'

declare const Deno: { env: { get(nome: string): string | undefined }; serve(h: (req: Request) => Response | Promise<Response>): void }

Deno.serve(criarHandler({
  token: () => Deno.env.get('MONDAY_API_TOKEN'),
  buscar: async token => {
    const reports = paraReports(await buscarItens(token))
    return JSON.stringify({ geradoEm: new Date().toISOString(), fonte: 'API monday (ao vivo)', reports })
  },
}))
