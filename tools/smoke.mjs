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
  const shot = async n => { if (shots) { await p.waitForTimeout(900); await p.screenshot({ path: `${shots}/${name}-${n}.png`, fullPage: true }); } };
  const noOverflow = async where => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${name}: scroll horizontal em ${where}`);
  const menu = async () => { if (viewport.width < 900) await p.click('[data-shell="menu"]'); };
  await p.goto(file); await p.waitForSelector('#lg-input'); await shot('0-login'); await noOverflow('entrada');
  await p.fill('#lg-input', 'Auto Cliente Lda'); assert.equal(await p.locator('#lg-nome').innerText(), 'Auto Cliente Lda');
  await p.click('#nx-entrar'); await p.waitForSelector('.nx-brand-name'); assert.equal(await p.locator('.nx-brand-name').innerText(), 'Auto Cliente Lda', 'nome do cliente aplicado na entrada');
  await p.fill('#nx-q', 'toyota').catch(() => {}); if (viewport.width > 720) { await p.waitForSelector('#nx-q-pop a'); await p.fill('#nx-q', ''); }
  await p.click('[data-shell="alertas"]'); await p.waitForSelector('#nx-alertas a'); await p.click('.nx-top-title'); await p.waitForSelector('.nx-kpi'); await shot('1-painel'); await noOverflow('painel');
  assert.equal(await p.locator('.nx-kpi').count(), 6, 'admin vê 6 indicadores');
  assert.equal(await p.locator('.nx-chart g.b').count(), 6);
  // Viaturas: filtro e detalhe
  await menu(); await p.click('.nx-nav a[href="#viaturas"]'); await p.waitForSelector('.nx-vcard'); await shot('2-viaturas'); await noOverflow('viaturas');
  assert.equal(await p.locator('.nx-vcard').count(), 15);
  await p.click('[data-act="vista"][data-id="lista"]'); await p.waitForSelector('#vf-rows tbody tr'); assert.equal(await p.locator('#vf-rows tbody tr').count(), 15); await noOverflow('viaturas-lista'); await p.click('[data-act="vista"][data-id="grelha"]');
  await p.fill('#vf-q', 'zzz'); assert.match(await p.locator('#vf-rows').innerText(), /Nenhuma viatura/); await p.fill('#vf-q', '');
  await p.selectOption('#vf-estado', 'disponivel'); await p.locator('.nx-vcard').first().click();
  await p.waitForSelector('#sim-preco'); await shot('3-viatura'); await noOverflow('viatura');
  const antes = await p.locator('#fin-box .total').innerText(); await p.fill('#sim-preco', '1000');
  assert.notEqual(await p.locator('#fin-box .total').innerText(), antes, 'simulador recalcula'); assert.ok(await p.locator('#fin-box .total .nx-neg').count());
  // Fotografia real da viatura (reduzida no browser)
  await p.setInputFiles('#foto-input', { name: 'f.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') });
  await p.waitForSelector('.nx-stage.hero img'); await p.click('[data-act="rmFoto"]'); await p.waitForSelector('.nx-stage.hero svg');
  // Despesa
  await p.click('[data-act="addDesp"]'); await p.fill('#f-valor', '250'); await p.fill('#f-descricao', 'Pintura do para-choques'); await p.click('.nx-modal-foot .is-primary');
  await p.waitForSelector('text=Pintura do para-choques');
  // Venda → documento
  await p.click('[data-act="vender"]'); await p.fill('#f-nome', 'Cliente de Teste'); await shot('4-venda-modal'); await p.click('.nx-modal-foot .is-primary');
  await p.waitForSelector('.nx-doc'); await shot('5-documento'); await noOverflow('documento');
  assert.match(await p.locator('.nx-doc').innerText(), /Cliente de Teste/);
  await menu(); await p.click('.nx-nav a[href="#vendas"]'); await p.waitForSelector('.nx-table tbody tr'); assert.equal(await p.locator('.nx-table tbody tr').count(), 16); await shot('5b-vendas'); await noOverflow('vendas');
  // Leads: mover de fase
  await menu(); await p.click('.nx-nav a[href="#leads"]'); await p.waitForSelector('.nx-lead'); await shot('6-leads'); await noOverflow('leads');
  const novos = await p.locator('[data-fase="novo"] .nx-lead').count();
  await p.locator('[data-fase="novo"] .nx-lead select').first().selectOption('contactado');
  await p.waitForFunction(k => document.querySelectorAll('[data-fase="novo"] .nx-lead').length === k, novos - 1);
  await menu(); await p.click('.nx-nav a[href="#clientes"]'); await p.waitForSelector('text=Cliente de Teste'); await noOverflow('clientes');
  // Definições: marca e reposição
  await p.click('[data-shell="personalizar"]'); await p.fill('#pz-nome', 'Stand Exemplo'); await p.click('.nx-modal [data-cor="#8B1E3F"]'); await shot('7a-personalizar'); await p.click('.nx-modal-foot .is-primary');
  await p.waitForFunction(() => document.querySelector('.nx-brand-name').textContent === 'Stand Exemplo'); await shot('7-definicoes'); await noOverflow('definicoes');
  assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--brand').trim()), '#8B1E3F');
  await p.reload(); await p.waitForSelector('.nx-brand-name'); assert.equal(await p.locator('.nx-brand-name').innerText(), 'Stand Exemplo', 'persistência após recarregar');
  await menu(); await p.click('.nx-nav a[href="#definicoes"]'); await p.click('[data-act="repor"]'); await p.click('.nx-modal-foot .is-danger'); await p.waitForFunction(() => document.querySelector('.nx-brand-name').textContent === 'Vale Sereno Automóveis');
  await menu(); await p.click('.nx-nav a[href="#demo"]'); await p.waitForSelector('.nx-table'); await shot('8-demo'); await noOverflow('demo');
  // Perfil de vendas noutra empresa: sem dados financeiros, sem definições, dados isolados
  await menu(); await p.click('[data-shell="sair"]'); await p.waitForSelector('#lg-input'); assert.equal(await p.inputValue('#lg-input'), 'Vale Sereno Automóveis'); await p.click('[data-tenant="atlantica"]'); await p.click('[data-user="u2"]'); await p.click('#nx-entrar');
  await p.waitForSelector('.nx-kpi'); await shot('9-vendedor');
  assert.equal(await p.locator('.nx-kpi').count(), 4, 'vendedor não vê capital nem margem');
  assert.equal(await p.locator('.nx-nav a[href="#definicoes"]').count(), 0);
  await p.evaluate(() => { location.hash = 'definicoes'; }); await p.waitForTimeout(150); assert.equal(await p.evaluate(() => location.hash), '#painel', 'rota protegida');
  await menu(); await p.click('.nx-nav a[href="#viaturas"]'); await p.waitForSelector('.nx-vcard'); assert.equal(await p.locator('.nx-vcard').count(), 8, 'stock da segunda empresa'); await shot('9b-vendedor-stock');
  assert.equal(await p.locator('text=Margem líquida').count(), 0);
  assert.equal(await p.evaluate(() => NX.store.list('clientes').some(c => c.nome === 'Cliente de Teste')), false, 'dados isolados por empresa');
  await ctx.close();
}
await run('desktop', { width: 1366, height: 800 }, 'light');
await run('telemovel', { width: 390, height: 800 }, 'dark');
await browser.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('OK — fluxo completo validado em computador (claro) e telemóvel (escuro)');
