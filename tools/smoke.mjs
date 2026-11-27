// Teste de fumo no browser (Playwright): percorre o fluxo da demonstração e falha em qualquer erro de consola.
// Uso: node tools/smoke.mjs [pasta-de-capturas]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // instalado globalmente ou via npm i -D playwright
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const file = 'file://' + fileURLToPath(new URL('../dist/noveraxis-stand.html', import.meta.url));
const shots = process.argv[2];
const browser = await chromium.launch();
const errors = [];
async function run(name, viewport, scheme) {
  const ctx = await browser.newContext({ viewport, colorScheme: scheme });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(`${name}: ${e.message}`));
  p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
  const shot = async n => { if (shots) await p.screenshot({ path: `${shots}/${name}-${n}.png`, fullPage: true }); };
  const noOverflow = async where => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${name}: scroll horizontal em ${where}`);
  const menu = async () => { if (viewport.width < 900) await p.click('[data-shell="menu"]'); };
  await p.goto(file); await shot('0-login');
  await p.click('#nx-entrar'); await p.waitForSelector('.nx-kpi'); await shot('1-painel'); await noOverflow('painel');
  assert.equal(await p.locator('.nx-kpi').count(), 6, 'admin vê 6 indicadores');
  assert.equal(await p.locator('.nx-chart g.b').count(), 6);
  // Viaturas: filtro e detalhe
  await menu(); await p.click('.nx-nav a[href="#viaturas"]'); await p.waitForSelector('#vf-rows tr'); await shot('2-viaturas'); await noOverflow('viaturas');
  const n = await p.locator('#vf-rows tr').count(); assert.equal(n, 15);
  await p.fill('#vf-q', 'zzz'); assert.match(await p.locator('#vf-rows').innerText(), /Nenhuma viatura/); await p.fill('#vf-q', '');
  await p.selectOption('#vf-estado', 'disponivel'); await p.locator('#vf-rows tr').first().click();
  await p.waitForSelector('#sim-preco'); await shot('3-viatura'); await noOverflow('viatura');
  const antes = await p.locator('#fin-box .total').innerText(); await p.fill('#sim-preco', '1000');
  assert.notEqual(await p.locator('#fin-box .total').innerText(), antes, 'simulador recalcula'); assert.ok(await p.locator('#fin-box .total .nx-neg').count());
  // Despesa
  await p.click('[data-act="addDesp"]'); await p.fill('#f-valor', '250'); await p.fill('#f-descricao', 'Pintura do para-choques'); await p.click('.nx-modal-foot .is-primary');
  await p.waitForSelector('text=Pintura do para-choques');
  // Venda → documento
  await p.click('[data-act="vender"]'); await p.fill('#f-nome', 'Cliente de Teste'); await shot('4-venda-modal'); await p.click('.nx-modal-foot .is-primary');
  await p.waitForSelector('.nx-doc'); await shot('5-documento'); await noOverflow('documento');
  assert.match(await p.locator('.nx-doc').innerText(), /Cliente de Teste/);
  await menu(); await p.click('.nx-nav a[href="#vendas"]'); await p.waitForSelector('.nx-table tbody tr'); assert.equal(await p.locator('.nx-table tbody tr').count(), 16); await noOverflow('vendas');
  // Leads: mover de fase
  await menu(); await p.click('.nx-nav a[href="#leads"]'); await p.waitForSelector('.nx-lead'); await shot('6-leads'); await noOverflow('leads');
  const novos = await p.locator('[data-fase="novo"] .nx-lead').count();
  await p.locator('[data-fase="novo"] .nx-lead select').first().selectOption('contactado');
  await p.waitForFunction(k => document.querySelectorAll('[data-fase="novo"] .nx-lead').length === k, novos - 1);
  await menu(); await p.click('.nx-nav a[href="#clientes"]'); await p.waitForSelector('text=Cliente de Teste'); await noOverflow('clientes');
  // Definições: marca e reposição
  await menu(); await p.click('.nx-nav a[href="#definicoes"]'); await p.fill('#f-nome', 'Stand Exemplo'); await p.click('[data-act="cor"][data-id="#7A1F2B"]'); await p.click('[data-act="guardar"]');
  await p.waitForFunction(() => document.querySelector('.nx-brand-name').textContent === 'Stand Exemplo'); await shot('7-definicoes'); await noOverflow('definicoes');
  assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--brand').trim()), '#7A1F2B');
  await p.reload(); await p.waitForSelector('.nx-brand-name'); assert.equal(await p.locator('.nx-brand-name').innerText(), 'Stand Exemplo', 'persistência após recarregar');
  await p.click('[data-act="repor"]'); await p.click('.nx-modal-foot .is-danger'); await p.waitForFunction(() => document.querySelector('.nx-brand-name').textContent === 'Vale Sereno Automóveis');
  await menu(); await p.click('.nx-nav a[href="#demo"]'); await p.waitForSelector('.nx-table'); await shot('8-demo'); await noOverflow('demo');
  // Perfil de vendas noutra empresa: sem dados financeiros, sem definições, dados isolados
  await menu(); await p.click('[data-shell="sair"]'); await p.click('[data-tenant="atlantica"]'); await p.click('[data-user="u2"]'); await p.click('#nx-entrar');
  await p.waitForSelector('.nx-kpi'); await shot('9-vendedor');
  assert.equal(await p.locator('.nx-kpi').count(), 4, 'vendedor não vê capital nem margem');
  assert.equal(await p.locator('.nx-nav a[href="#definicoes"]').count(), 0);
  await p.evaluate(() => { location.hash = 'definicoes'; }); await p.waitForTimeout(150); assert.equal(await p.evaluate(() => location.hash), '#painel', 'rota protegida');
  await menu(); await p.click('.nx-nav a[href="#viaturas"]'); await p.waitForSelector('#vf-rows tr'); assert.equal(await p.locator('#vf-rows tr').count(), 8, 'stock da segunda empresa');
  assert.equal(await p.locator('th:has-text("Custo total")').count(), 0);
  assert.equal(await p.evaluate(() => NX.store.list('clientes').some(c => c.nome === 'Cliente de Teste')), false, 'dados isolados por empresa');
  await ctx.close();
}
await run('desktop', { width: 1366, height: 800 }, 'light');
await run('telemovel', { width: 390, height: 800 }, 'dark');
await browser.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('OK — fluxo completo validado em computador (claro) e telemóvel (escuro)');
