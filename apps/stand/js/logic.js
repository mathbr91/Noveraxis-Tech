/* Noveraxis Stand — regras de negócio puras (sem DOM), testáveis em Node: tools/test-logic.mjs
   Valores monetários com IVA incluído. Os cálculos de IVA são ESTIMATIVAS de gestão e não
   substituem o apuramento do contabilista certificado. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var NX = root.NX = root.NX || {};
  var L = NX.standLogic = {};
  var TAXA = 0.23, FATOR = TAXA / (1 + TAXA); // IVA contido num valor com IVA incluído

  L.ESTADOS = { preparacao: ['Em preparação', 'warn'], disponivel: ['Disponível', 'ok'], reservado: ['Reservada', 'info'], vendido: ['Vendida', ''] };
  L.FASES = [['novo', 'Novo'], ['contactado', 'Contactado'], ['testdrive', 'Test-drive'], ['proposta', 'Proposta'], ['ganho', 'Ganho'], ['perdido', 'Perdido']];
  L.FASES_ATIVAS = ['novo', 'contactado', 'testdrive', 'proposta'];

  L.despesas = function (v) { return (v.despesas || []).reduce(function (t, d) { return t + (+d.valor || 0); }, 0); };
  L.custo = function (v) { return (+v.precoCompra || 0) + L.despesas(v); };
  /* IVA a entregar ao Estado na venda.
     Regime da margem (bens em segunda mão): incide sobre (venda − compra), nunca negativo.
     Regime geral: IVA liquidado na venda menos IVA deduzido na compra. */
  L.iva = function (v, preco) {
    var dif = preco - (+v.precoCompra || 0);
    return v.regimeIva === 'geral' ? dif * FATOR : Math.max(0, dif) * FATOR;
  };
  L.resultado = function (v, preco) {
    preco = preco == null ? +v.precoVenda : +preco;
    var custo = L.custo(v), bruta = preco - custo, iva = L.iva(v, preco), liquida = bruta - iva;
    return { preco: preco, custo: custo, bruta: bruta, iva: iva, liquida: liquida, pct: preco > 0 ? liquida / preco : 0 };
  };
  /* Preço abaixo do qual a venda dá prejuízo (margem líquida = alvo) */
  L.precoMinimo = function (v, alvo) { return Math.ceil((+v.precoCompra || 0) + (L.despesas(v) + (alvo || 0)) * (1 + TAXA)); };
  L.diasStock = function (v, hoje) { var a = NX.util.parse(v.dataEntrada), b = NX.util.parse(v.dataVenda || hoje); return Math.max(0, Math.round((b - a) / 864e5)); };
  L.emStock = function (v) { return v.estado !== 'vendido'; };
  L.faixaStock = function (dias) { return dias <= 30 ? 0 : dias <= 60 ? 1 : dias <= 90 ? 2 : 3; };
  L.FAIXAS = ['0–30 dias', '31–60 dias', '61–90 dias', '+90 dias'];
  L.garantiaAte = function (venda) { return NX.util.addMonths(venda.data, venda.garantiaMeses || 18); };
  /* Prestação mensal constante (sistema francês). tan em %, ex.: 8.5. Simulação indicativa. */
  L.prestacao = function (capital, tan, meses) { if (capital <= 0 || meses <= 0) return 0; var i = tan / 1200; return i === 0 ? capital / meses : capital * i / (1 - Math.pow(1 + i, -meses)); };
  L.TIPOS = [['hatch', 'Utilitário / compacto'], ['suv', 'SUV'], ['sedan', 'Berlina'], ['carrinha', 'Carrinha']];
  L.nomeViatura = function (v) { return v.marca + ' ' + v.modelo; };
})();
