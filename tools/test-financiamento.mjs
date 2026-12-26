// Testes do motor da calculadora de financiamentos. Uso: node tools/test-financiamento.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = vm.createContext({ Math, Date });
for (const f of ['regras', 'calc']) vm.runInContext(readFileSync(new URL(`../apps/financiamento/js/${f}.js`, import.meta.url), 'utf8'), ctx);
const C = ctx.CALC;
const near = (a, b, e = 0.011, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} ≠ ${b}`);
const casa = { tipo: 'casa', finalidade: 'hpp', perfil: 'particular', base: 200000, meses: 360, taxa: 'fixa', tan: 3, data: '2026-12-31' };
const auto = { tipo: 'auto', estado: 'usado', perfil: 'particular', base: 15000, meses: 84, taxa: 'fixa', tan: 9, comAbertura: 200, data: '2026-12-26' };
const emp = { ...auto, perfil: 'empresa' };

// Valores conhecidos: 200 000 € a 30 anos, TAN 3 % → 843,21 €/mês; HPP sem selo nos juros
let s = C.simular(casa); near(s.prestacao, 843.21); near(s.juros, 103554.90, 5); assert.equal(C.soma(s.linhas, 'selo'), 0);
near(s.arranque.seloCapital, 1200); // 0,6 %
// Taxa efetiva sem custos = (1+TAN/12)^12−1
near(C.taxaEfetiva(200000, s.linhas.map(l => l.total)), (Math.pow(1 + 0.03 / 12, 12) - 1) * 100, 0.001);
assert.ok(s.taeg > 3.0416, 'custos iniciais aumentam a TAEG');
// Selo por regime
assert.equal(C.fiscal(auto).capital, 0.0176); assert.equal(C.fiscal(emp).capital, 0.006); assert.equal(C.fiscal({ ...emp, meses: 48 }).capital, 0.005);
near(C.fiscal({ ...auto, meses: 6 }).capital, 0.00846, 1e-9); assert.equal(C.fiscal({ ...auto, base: 80000 }).capital, 0.006);
assert.equal(C.fiscal({ ...casa, finalidade: 'sec' }).juros, 0.04);
// Selo de 4 % sobre os juros em cada prestação
s = C.simular(auto); for (const l of s.linhas) near(l.selo, l.juros * 0.04);
near(C.pmt(15000, 0.09 / 12 * 1.04, 84), s.prestacao);
// Invariantes em muitas combinações
for (const tipo of ['auto', 'casa', 'pessoal']) for (const taxa of ['fixa', 'variavel', 'mista']) for (const meses of [1, 6, 12, 59, 84, 480]) for (const tan of [0, 0.5, 14]) for (const carencia of [0, 5]) for (const residual of [0, 4000]) for (const financiarCustos of [false, true]) {
  const p = { tipo, taxa, meses, tan, carencia, residual, financiarCustos, finalidade: 'sec', perfil: 'particular', base: 20000, indexante: 3, spread: 1, mesesFixos: 24, comAbertura: 150, segMensal: 10, comMensal: 2, data: '2027-01-31' };
  const r = C.simular(p), id = JSON.stringify(p), u = r.linhas.at(-1);
  assert.equal(r.linhas.length, meses, id); assert.equal(u.saldo, 0, id); near(C.soma(r.linhas, 'capital'), r.capital, 0.011, id);
  near(r.mtic, r.montante + r.juros + r.selo + r.seguros + r.comissoes + r.outros, 0.03, id);
  assert.ok(r.taeg >= 0 && r.linhas.every(l => l.saldo >= 0 && l.capital >= 0 && isFinite(l.total)), id);
  if (meses > 12 && residual === 0) { const i = u.tan / 1200 * 1.04, lim = 0.02 * (i ? (Math.pow(1 + i, meses) - 1) / i : meses); near(u.prestacao, r.linhas.at(-2).prestacao, lim, 'última ' + id); } // acumulação máxima de arredondamentos ao cêntimo
  if (meses > 12 && residual) assert.ok(u.capital >= residual - 60, id);
  near(C.prestacao(p), r.prestacao, meses > 6 ? 0.011 : 1e9, id);
}
// Custos financiados: o cliente recebe o valor pedido
let f = C.arranque({ ...auto, financiarCustos: true }); near(f.capital - f.seloCapital - f.comissao, 15000); near(f.seloCapital, f.capital * 0.0176);
// Inversos: ida e volta
const max = C.maxBase(auto, 250); assert.ok(C.prestacao({ ...auto, base: max }) <= 250 && C.prestacao({ ...auto, base: max + 2 }) > 250);
const mm = C.minMeses(auto, 250, 120); assert.ok(C.prestacao({ ...auto, meses: mm }) <= 250 && C.prestacao({ ...auto, meses: mm - 1 }) > 250);
assert.equal(C.minMeses(auto, 50, 120), null); assert.equal(C.maxBase(auto, 0), 0);
// Amortização antecipada
const ex = { valor: 10000, mes: 12, freq: 'unica', efeito: 'prazo', comissao: 0.5 };
let e = C.comparaExtra(casa, ex); assert.ok(e.mesesPoupados > 20 && e.poupancaLiquida > 0); near(e.comissao, 52); near(e.poupancaLiquida, e.poupancaJuros - e.comissao, 0.05);
let e2 = C.comparaExtra(casa, { ...ex, efeito: 'prestacao' }); assert.equal(e2.mesesPoupados, 0); assert.ok(e2.novaPrestacao < 843 && e2.poupancaJuros < e.poupancaJuros);
assert.equal(C.comparaExtra(casa, { ...ex, freq: 'mensal', valor: 5000 }).linhas.at(-1).saldo, 0);
// Taxa mista: a amortização continua a encurtar o prazo depois da mudança de taxa
const mista = { ...casa, taxa: 'mista', mesesFixos: 60, indexante: 3, spread: 0.8 }; e = C.comparaExtra(mista, ex);
assert.ok(e.mesesPoupados > 15, 'mista encurta'); assert.ok(e.linhas.at(-1).total <= e.linhas.at(-2).total + 3); near(e.poupancaLiquida, e.poupancaJuros - e.comissao, 0.05);
for (const freq of ['unica', 'anual', 'mensal']) for (const efeito of ['prazo', 'prestacao']) for (const q of [casa, mista, auto, { ...auto, residual: 4000 }, { ...auto, tan: 0 }, { ...auto, carencia: 18 }]) {
  const r = C.comparaExtra(q, { valor: 300, mes: 12, freq, efeito, comissao: 0 }), id = JSON.stringify([freq, efeito, q]);
  assert.equal(r.linhas.at(-1).saldo, 0, id); near(C.soma(r.linhas, 'capital') + r.amortizado, q.base, 0.011, id); assert.ok(r.poupancaLiquida >= -0.05 && r.mesesPoupados >= 0, id);
}
near(C.soma(C.comparaExtra(auto, { ...ex, valor: 99999 }).linhas, 'extra') + C.soma(C.comparaExtra(auto, { ...ex, valor: 99999 }).linhas, 'capital'), 15000);
// IMT 2026: parcelas a abater publicadas
const imt = (v, o = {}) => C.imt(v, { finalidade: 'hpp', data: '2026-06-01', ...o });
assert.equal(imt(106346).imt, 0); near(imt(140000).imt, 140000 * .02 - 2126.92); near(imt(180000).imt, 180000 * .05 - 6491.02); near(imt(250000).imt, 250000 * .07 - 10457.96, .02); near(imt(400000).imt, 400000 * .08 - 13763.35, .02);
near(imt(700000).imt, 42000); near(imt(2e6).imt, 150000); near(imt(400000, { finalidade: 'sec' }).imt, 400000 * .08 - 12699.89, .02);
assert.deepEqual({ ...imt(330539, { jovem: true }) }, { imt: 0, selo: 0, provisorio: false }); near(imt(400000, { jovem: true }).imt, 69461 * .08); near(imt(250000).selo, 2000);
assert.equal(imt(108792, { data: '2027-01-02' }).imt, 0);
// Esforço e TAEG máxima
near(C.esforco(casa, 2000, 0).stress, 843.21 / 20, .01); const v = C.esforco({ ...casa, taxa: 'variavel', indexante: 3, spread: 1 }, 3000, 100); assert.equal(v.choque, 1.5); near(v.prestacaoStress, C.pmt(200000, .055 / 12, 360));
assert.equal(C.taegMaxima(auto).max, 14.3); assert.equal(C.taegMaxima({ ...auto, estado: 'novo', data: '2027-01-01' }).max, 11); assert.equal(C.taegMaxima({ ...auto, data: '2027-05-01' }).fora, true); assert.equal(C.taegMaxima(emp), null); assert.equal(C.taegMaxima(casa), null);
assert.equal(C.addMeses('2027-01-31', 1), '2027-02-28'); assert.equal(C.addMeses('2026-12-31', 14), '2028-02-29');
console.log('OK — motor de financiamento validado');
