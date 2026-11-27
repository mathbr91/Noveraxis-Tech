// Testes das regras de negócio do Noveraxis Stand. Uso: node tools/test-logic.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = vm.createContext({ Intl, Math, Date, JSON, console });
for (const f of ['core/js/nx-core.js', 'apps/stand/js/logic.js']) vm.runInContext(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), ctx);
const { standLogic: L, util: U } = ctx.NX;
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} ≠ ${b}`);

const v = { precoCompra: 10000, precoVenda: 13690, regimeIva: 'margem', despesas: [{ valor: 300 }, { valor: 200 }], dataEntrada: '2026-01-01' };
assert.equal(L.custo(v), 10500);
let r = L.resultado(v);
near(r.bruta, 3190); near(r.iva, 3690 * 23 / 123); near(r.liquida, 3190 - 690); // margem 3690 → IVA 690
near(L.resultado(v, 9000).iva, 0);                       // venda abaixo da compra: sem IVA no regime da margem
near(L.resultado({ ...v, regimeIva: 'geral' }, 9000).iva, -1000 * 23 / 123); // regime geral: crédito de IVA
const min = L.precoMinimo(v, 0);
assert.ok(L.resultado(v, min).liquida > -0.01 && L.resultado(v, min - 2).liquida < 0, 'preço mínimo é o limiar de prejuízo');
assert.equal(L.diasStock(v, '2026-01-31'), 30);
assert.equal(L.diasStock({ ...v, dataVenda: '2026-01-11' }, '2026-06-01'), 10);
assert.deepEqual([0, 30, 31, 60, 61, 90, 91].map(L.faixaStock), [0, 0, 1, 1, 2, 2, 3]);
assert.equal(L.garantiaAte({ data: '2026-08-31', garantiaMeses: 18 }), '2028-02-29'); // fim de mês em ano bissexto
assert.equal(U.addMonths('2026-01-31', 1), '2026-02-28');
assert.equal(U.days('2026-03-28', '2026-03-30'), 2);     // atravessa mudança de hora
near(L.prestacao(12000, 0, 48), 250); near(L.prestacao(10000, 12, 12), 888.49); assert.equal(L.prestacao(0, 8, 48), 0); // financiamento
console.log('OK — regras de negócio validadas');
