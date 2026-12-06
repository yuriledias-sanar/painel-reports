// Verificação no navegador real (Playwright). Uso: npm run dev (outro terminal) e depois
//   node scripts/verify-screenshot.mjs [url]
import { createRequire } from 'node:module'

// Playwright vem instalado no ambiente (fora do projeto); NODE_PATH=$(npm root -g) aponta para ele.
const { chromium } = createRequire(import.meta.url)('playwright')

const url = process.argv[2] ?? 'http://127.0.0.1:5173/'
const falhas = []
const confere = (nome, ok, extra = '') => { console.log(`${ok ? 'OK  ' : 'FALHA'} ${nome} ${extra}`); if (!ok) falhas.push(nome) }

const b = await chromium.launch()
const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 })
const p = await ctx.newPage()
const logs = []
p.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(m.text().slice(0, 200)) })
p.on('pageerror', e => logs.push('pageerror: ' + e.message.slice(0, 200)))

const cartao = nome => p.locator(`section[aria-label="${nome}"]`)
const contagem = async nome => (await cartao(nome).getByTestId('contagem').textContent())?.trim()
const esperar = async nome => { await cartao(nome).waitFor(); await p.waitForTimeout(900) }

await p.goto(url)
await esperar('Backlog pendente')
confere('Sanarflix · Backlog pendente (SLA 7) = 0', (await contagem('Backlog pendente')) === '0')
confere('Sanarflix · Slides (SLA 7) = 15', (await contagem('Slides')) === '15')
confere('Sanarflix · Edição (SLA 15) = 3', (await contagem('Edição')) === '3')
confere('Sanarflix · Pedagógico (SLA 0) = 9', (await contagem('Pedagógico')) === '9')
await p.screenshot({ path: 'docs/screenshots/sanarflix.png', fullPage: true })

// SLA: mudar e persistir
const campo = cartao('Backlog pendente').getByLabel('Há mais de (dias)')
await campo.fill('0')
await p.waitForTimeout(500)
confere('SLA 0 recalcula o Backlog para 12', (await contagem('Backlog pendente')) === '12', `(veio ${await contagem('Backlog pendente')})`)
await p.reload()
await esperar('Backlog pendente')
confere('SLA persiste após recarregar', (await campo.inputValue()) === '0')

// Layout: arrastar o cartão Slides pelo cabeçalho e persistir
const alvo = cartao('Slides').locator('xpath=..')
const antes = await alvo.boundingBox()
const alca = cartao('Slides').locator('.widget-drag-handle')
const h = await alca.boundingBox()
await p.mouse.move(h.x + 20, h.y + 10)
await p.mouse.down()
await p.mouse.move(h.x + 20 + 300, h.y + 10 + 200, { steps: 12 })
await p.mouse.up()
await p.waitForTimeout(800)
const depois = await alvo.boundingBox()
confere('arrastar move o cartão', Math.abs(depois.x - antes.x) > 50 || Math.abs(depois.y - antes.y) > 50, `(${Math.round(antes.x)},${Math.round(antes.y)}) → (${Math.round(depois.x)},${Math.round(depois.y)})`)
await p.reload()
await esperar('Slides')
const recarregado = await cartao('Slides').locator('xpath=..').boundingBox()
confere('layout persiste após recarregar', Math.abs(recarregado.x - depois.x) < 3 && Math.abs(recarregado.y - depois.y) < 3, `(${Math.round(recarregado.x)},${Math.round(recarregado.y)})`)

// Troca de BU preserva
await p.getByRole('button', { name: 'Pós' }).click()
await esperar('Em análise')
confere('Pós · Em análise (SLA 15) tem contagem', Number(await contagem('Em análise')) > 0, `(${await contagem('Em análise')})`)
await p.screenshot({ path: 'docs/screenshots/pos.png', fullPage: true })
await p.getByRole('button', { name: 'Sanarflix' }).click()
await esperar('Backlog pendente')
confere('voltar ao Sanarflix mantém o SLA 0', (await cartao('Backlog pendente').getByLabel('Há mais de (dias)').inputValue()) === '0')

// Detalhe ao clicar numa barra
await cartao('Pedagógico').locator('.recharts-bar-rectangle').first().click()
const dialogo = p.getByRole('dialog')
await dialogo.waitFor()
confere('clicar na barra abre a lista com 9 aulas', (await dialogo.textContent()).includes('9 aulas'))
await p.screenshot({ path: 'docs/screenshots/detalhe.png' })
await p.keyboard.press('Escape')

// Restaurar
await p.getByRole('button', { name: 'Restaurar' }).click()
await p.getByRole('dialog').getByRole('button', { name: 'Restaurar' }).click()
await p.waitForTimeout(500)
confere('Restaurar volta o SLA do Backlog para 7', (await cartao('Backlog pendente').getByLabel('Há mais de (dias)').inputValue()) === '7')

confere('sem erros no console', logs.length === 0, logs.join(' | '))
await b.close()
if (falhas.length) { console.error(`\n${falhas.length} falha(s)`); process.exit(1) }
console.log('\nTudo certo.')
