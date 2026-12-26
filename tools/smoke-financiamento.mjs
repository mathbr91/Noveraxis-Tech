// Teste de fumo da calculadora MASM CAR. Uso: node tools/smoke-financiamento.mjs [pasta-de-capturas]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const file = 'file://' + fileURLToPath(new URL('../dist/noveraxis-financiamento.html', import.meta.url)), shots = process.argv[2];
const b = await chromium.launch(), erros = [];
for (const [nome, viewport, colorScheme] of [['pc', { width: 1366, height: 850 }, 'light'], ['painel', { width: 720, height: 850 }, 'light'], ['tel', { width: 360, height: 780 }, 'dark']]) {
  const ctx = await b.newContext({ viewport, colorScheme, acceptDownloads: true }), p = await ctx.newPage();
  p.on('pageerror', e => erros.push(nome + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_/.test(m.text())) erros.push(nome + ': ' + m.text()); });
  await p.goto(file);
  const big = () => p.locator('.res .big').innerText();
  const cabe = async q => { assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nome}: scroll horizontal em ${q}`); if (shots) await p.screenshot({ path: `${shots}/${nome}-${q}.png`, fullPage: true }); };
  assert.ok(await p.evaluate(() => document.getElementById('logo').naturalWidth === 407), 'logótipo');
  for (const t of ['auto', 'casa', 'pessoal']) { await p.click('#t-' + t); assert.match(await big(), /\d+,\d\d/); await cabe(t); }
  // Números em formato português, inválidos e fora de limites
  await p.click('#t-auto'); await p.fill('#c-preco', '25.000,50'); assert.equal(await p.evaluate(() => JSON.parse(localStorage['masmcar-financiamento-v1']).f.auto.preco), 25000.5);
  const antes = await big(); await p.fill('#c-preco', 'abc'); assert.equal(await big(), antes); assert.match(await p.locator('#c-preco-s').innerText(), /número/); await p.locator('#c-preco').blur(); assert.match(await p.inputValue('#c-preco'), /25.000,50/);
  await p.fill('#c-tan', '7.5'); assert.match(await p.locator('.res dl').innerText(), /7,500/);
  await p.fill('#c-entrada', '30000'); assert.match(await p.locator('.res').innerText(), /não há valor a financiar/); await p.fill('#c-entrada', '5000');
  // Cálculos inversos
  await p.click('#b-modo-montante'); await p.fill('#c-alvo', '300'); assert.match(await p.locator('.res').innerText(), /Pode financiar até/);
  await p.click('#b-modo-prazo'); assert.match(await big(), /meses/); await p.fill('#c-alvo', '10'); assert.match(await p.locator('.res').innerText(), /Nem em/); await p.click('#b-modo-prestacao');
  // Taxa acima do máximo, prazos, amortização
  await p.fill('#c-tan', '20'); assert.match(await p.locator('#checks').innerText(), /acima do máximo legal/); await p.fill('#c-tan', '8');
  await p.click('#pz-60'); assert.equal(await p.inputValue('#c-prazo'), '60'); await p.click('#b-exEfeito-prestacao'); assert.match(await p.locator('#extra').innerText(), /Prestação após/);
  await p.click('#b-vista-mensal'); assert.equal(await p.locator('#plano tbody tr').count(), 60);
  // Cenários, texto do cliente (com HTML hostil), persistência
  await p.click('.cab [data-a=guardar]'); await p.click('#t-pessoal'); await p.click('.cab [data-a=guardar]'); assert.equal(await p.locator('.cn article').count(), 2);
  await p.fill('#k-nome', '<img src=x onerror=alert(1)>'); assert.match(await p.inputValue('#msg'), /onerror/); await cabe('cenarios');
  await p.reload(); assert.equal(await p.locator('.cn article').count(), 2); await p.locator('[data-a=abrir]').first().click(); assert.equal(await p.inputValue('#c-prazo'), '60');
  if (nome === 'pc') {
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=csv]')]); assert.match(d.suggestedFilename(), /\.csv$/);
    await p.evaluate(() => dispatchEvent(new Event('beforeprint'))); assert.equal(await p.locator('#papel img').count(), 1, 'nome do cliente escapado');
    // Margens próprias do documento, mesmo quando a impressora (Android) tem margem zero
    await p.emulateMedia({ media: 'print' }); const m = await p.evaluate(() => { const r = document.querySelector('#papel header').getBoundingClientRect(), g = s => getComputedStyle(document.querySelector(s)); return [r.left, r.top, innerWidth - r.right, g('#papel .mt').display, g('#papel .mt').breakInside]; });
    assert.ok(m[0] > 50 && m[1] > 45 && m[2] > 50, 'margens do PDF: ' + m); assert.deepEqual(m.slice(3), ['table-header-group', 'avoid'], 'margem repetida em cada página'); await p.emulateMedia({ media: null });
    if (shots) await p.pdf({ path: `${shots}/proposta.pdf`, preferCSSPageSize: true });
  }
  await p.click('#t-casa'); await p.click('#b-taxa-mista'); await p.click('#d3 summary'); await p.fill('#c-rendimento', '3000'); assert.match(await p.locator('#checks').innerText(), /p\.p\. mais alta/);
  await cabe('casa-mista'); await ctx.close();
}
await b.close(); if (erros.length) { console.error(erros.join('\n')); process.exit(1); }
console.log('OK — calculadora MASM CAR validada em computador, painel e telemóvel');
