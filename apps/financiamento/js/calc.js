/* Motor de cálculo de financiamentos (sem DOM). Testes: tools/test-financiamento.mjs
   Prestações constantes (sistema francês), arredondadas ao cêntimo; a última acerta a diferença.
   O imposto do selo sobre juros é incorporado na prestação: taxa do período = TAN/12 × (1 + selo). */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var R = root.REGRAS, C = root.CALC = {};
  var r2 = C.r2 = function (v) { return Math.round((v + Number.EPSILON) * 100) / 100; };
  var n = function (v) { return isFinite(+v) ? +v : 0; };

  C.addMeses = function (iso, m) {
    var p = iso.split('-').map(Number), t = p[1] - 1 + m, a = p[0] + Math.floor(t / 12), mm = ((t % 12) + 12) % 12;
    var d = Math.min(p[2], new Date(Date.UTC(a, mm + 1, 0)).getUTCDate());
    return a + '-' + String(mm + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  };
  /* i = taxa do período (fração); residual = valor em dívida após a última prestação constante */
  C.pmt = function (cap, i, meses, residual) {
    residual = residual || 0;
    if (cap <= 0 || meses <= 0) return 0;
    if (Math.abs(i) < 1e-12) return (cap - residual) / meses;
    var f = Math.pow(1 + i, -meses);
    return (cap - residual * f) * i / (1 - f);
  };

  C.eConsumo = function (p) { return p.tipo !== 'casa' && p.perfil !== 'empresa' && n(p.base) <= R.limiteConsumo; };
  C.fiscal = function (p) {
    var t = C.eConsumo(p) ? R.selo.consumo : R.selo.geral;
    return {
      capital: p.meses < 12 ? t.mes * p.meses : p.meses < 60 ? t.ano1 : t.ano5,
      juros: p.tipo === 'casa' && p.finalidade === 'hpp' ? 0 : R.selo.juros
    };
  };
  C.tanEm = function (p, k) { // TAN (%) aplicável à prestação n.º k
    var v = Math.max(0, n(p.indexante) + n(p.spread));
    return p.taxa === 'variavel' ? v : p.taxa === 'mista' ? (k <= p.mesesFixos ? n(p.tan) : v) : n(p.tan);
  };

  /* Montante, custos iniciais e capital em dívida à partida */
  C.arranque = function (p) {
    var f = C.fiscal(p), base = n(p.base), com = n(p.comAbertura) * (1 + R.selo.comissoes), outros = n(p.avaliacao) + n(p.segInicial);
    var cap = p.financiarCustos ? r2((base + com + outros) / (1 - f.capital)) : r2(base);
    var selo = r2(cap * f.capital);
    if (p.financiarCustos) selo = r2(cap - base - com - outros);
    var iniciais = r2(selo + com + outros);
    return { fiscal: f, capital: cap, seloCapital: selo, comissao: r2(com), outros: r2(outros), iniciais: iniciais, pagoInicio: p.financiarCustos ? 0 : iniciais };
  };
  C.encargos = function (p) { return { seguro: r2(n(p.segMensal)), comissao: r2(n(p.comMensal) * (1 + R.selo.comissoes)) }; };

  /* Prestação mensal total após a carência, sem gerar o plano (usada nos cálculos inversos) */
  C.prestacao = function (p) {
    var a = C.arranque(p), e = C.encargos(p), c = Math.min(n(p.carencia), p.meses - 1);
    return r2(C.pmt(a.capital, C.tanEm(p, c + 1) / 1200 * (1 + a.fiscal.juros), p.meses - c, Math.min(n(p.residual), a.capital))) + e.seguro + e.comissao;
  };

  /* extra: { valor, mes, freq: 'unica'|'anual'|'mensal', efeito: 'prazo'|'prestacao', comissao (%) } */
  C.plano = function (p, extra) {
    var a = C.arranque(p), e = C.encargos(p), saldo = a.capital, js = a.fiscal.juros, car = Math.min(n(p.carencia), p.meses - 1);
    var residual = Math.min(n(p.residual), a.capital), linhas = [], prest = 0, tanAnt = null, recalc = true, fim = p.meses; // fim: última prestação, antecipada pelas amortizações
    for (var k = 1; k <= fim && saldo > 0.004; k++) {
      var tan = C.tanEm(p, k), i = tan / 1200, juros = r2(saldo * i), selo = r2(saldo * i * js), cap;
      if (k <= car) cap = 0;
      else {
        if (recalc || tan !== tanAnt || k === car + 1) { prest = r2(C.pmt(saldo, i * (1 + js), fim - k + 1, residual)); recalc = false; }
        cap = r2(prest - juros - selo);
        if (cap > saldo) cap = saldo;
      }
      if (k === fim) cap = saldo; // inclui o valor residual e o acerto de cêntimos
      tanAnt = tan;
      saldo = r2(saldo - cap);
      var l = { n: k, data: C.addMeses(p.data, k), tan: tan, juros: juros, selo: selo, capital: cap, prestacao: r2(cap + juros + selo), seguro: e.seguro, comissao: e.comissao, extra: 0, custoExtra: 0 };
      if (extra && n(extra.valor) > 0 && saldo > 0 && k < fim && k >= extra.mes &&
          (k === extra.mes || extra.freq === 'mensal' || (extra.freq === 'anual' && (k - extra.mes) % 12 === 0))) {
        l.extra = Math.min(n(extra.valor), saldo);
        l.custoExtra = r2(l.extra * n(extra.comissao) / 100 * (1 + R.selo.comissoes));
        saldo = r2(saldo - l.extra);
        residual = Math.min(residual, saldo);
        if (extra.efeito === 'prestacao') recalc = true;
        else if (saldo > 0 && k > car) { // mantém a prestação e encurta o prazo, também para futuras revisões de taxa
          var j = i * (1 + js), f = (prest - saldo * j) / (prest - residual * j);
          var falta = j < 1e-12 ? (saldo - residual) / prest : f > 0 ? -Math.log(f) / Math.log(1 + j) : Infinity;
          fim = Math.min(fim, k + Math.max(1, Math.ceil(falta - 0.01)));
        }
      }
      l.saldo = saldo;
      l.total = r2(l.prestacao + l.seguro + l.comissao);
      linhas.push(l);
    }
    return linhas;
  };

  var soma = C.soma = function (l, c) { return r2(l.reduce(function (t, x) { return t + x[c]; }, 0)); };

  /* Taxa anual efetiva: taxa que iguala o montante recebido aos pagamentos (DL 133/2009, anexo I) */
  C.taxaEfetiva = function (recebido, fluxos) {
    if (!(recebido > 0) || !fluxos.length) return null;
    var va = function (i) { var s = 0, f = 1; for (var k = 0; k < fluxos.length; k++) { f /= 1 + i; s += fluxos[k] * f; } return s; };
    if (va(0) <= recebido + 1e-9) return 0;
    var lo = 0, hi = 1;
    while (va(hi) > recebido && hi < 1e6) hi *= 2;
    for (var x = 0; x < 100; x++) { var m = (lo + hi) / 2; if (va(m) > recebido) lo = m; else hi = m; }
    return (Math.pow(1 + lo, 12) - 1) * 100;
  };

  C.simular = function (p) {
    var a = C.arranque(p), l = C.plano(p), segT = p.segNaTaeg !== false, car = Math.min(n(p.carencia), p.meses - 1);
    var fluxos = l.map(function (x) { return x.total - (segT ? 0 : x.seguro); });
    var s = {
      capital: a.capital, arranque: a, linhas: l, prestacao: l.length ? l[Math.min(car, l.length - 1)].total : 0,
      juros: soma(l, 'juros'), selo: r2(soma(l, 'selo') + a.seloCapital), seguros: soma(l, 'seguro'), comissoes: r2(soma(l, 'comissao') + a.comissao), outros: a.outros
    };
    s.semSeguro = l.length ? l[Math.min(car, l.length - 1)].prestacao : 0;
    s.mtic = r2(fluxos.reduce(function (t, x) { return t + x; }, 0) + a.pagoInicio);
    s.montante = p.financiarCustos ? r2(n(p.base)) : a.capital; // montante efetivamente disponibilizado
    s.custo = r2(s.mtic - s.montante);
    s.taeg = C.taxaEfetiva(s.montante - a.pagoInicio, fluxos);
    s.tan = C.tanEm(p, 1);
    return s;
  };

  /* Cálculos inversos */
  C.maxBase = function (p, alvo) {
    var lo = 0, hi = Math.max(1, alvo * p.meses + n(p.residual) + 1), t = function (b) { return C.prestacao(Object.assign({}, p, { base: b })); };
    if (!(alvo > 0) || t(0.01) > alvo) return 0;
    for (var x = 0; x < 60; x++) { var m = (lo + hi) / 2; if (t(m) <= alvo) lo = m; else hi = m; }
    return Math.floor(lo);
  };
  C.minMeses = function (p, alvo, max) {
    for (var m = Math.max(1, n(p.carencia) + 1); m <= max; m++) if (C.prestacao(Object.assign({}, p, { meses: m })) <= alvo) return m;
    return null;
  };

  C.comparaExtra = function (p, extra) {
    var a = C.plano(p), b = C.plano(p, extra), custo = soma(b, 'custoExtra');
    var tot = function (l) { return soma(l, 'total'); };
    return {
      linhas: b, mesesPoupados: a.length - b.length, amortizado: soma(b, 'extra'), comissao: custo,
      poupancaJuros: r2(soma(a, 'juros') + soma(a, 'selo') - soma(b, 'juros') - soma(b, 'selo')),
      poupancaLiquida: r2(tot(a) - tot(b) - soma(b, 'extra') - custo),
      novaPrestacao: b.length > extra.mes ? b[extra.mes].total : 0
    };
  };

  /* IMT e selo na compra de habitação (continente) */
  C.imt = function (valor, op) {
    var ano = String(op.data || '').slice(0, 4), t = R.imt[ano] || R.imt[Object.keys(R.imt).sort()[+ano < 2026 ? 0 : Object.keys(R.imt).length - 1]];
    var hpp = op.finalidade === 'hpp', fim = hpp ? t.fimHpp : t.fimOutra, imposto, selo = valor * R.selo.aquisicao;
    if (valor > t.topo) imposto = valor * 0.075;
    else if (valor > fim) imposto = valor * 0.06;
    else {
      var lim = t.esc.concat(Infinity), tx = [hpp ? 0 : 0.01, 0.02, 0.05, 0.07, 0.08], ant = 0; imposto = 0;
      for (var i = 0; i < 5; i++) { if (valor > ant) imposto += (Math.min(valor, lim[i]) - ant) * tx[i]; ant = lim[i]; }
    }
    if (hpp && op.jovem && valor <= t.fimHpp) {
      var exc = Math.max(0, valor - t.esc[3]);
      imposto = exc * 0.08; selo = exc * R.selo.aquisicao;
    }
    return { imt: r2(imposto), selo: r2(selo), provisorio: !!t.provisorio };
  };

  /* Taxa de esforço (DSTI) com o agravamento de taxa do Banco de Portugal */
  C.esforco = function (p, rendimento, outras) {
    if (!(rendimento > 0)) return null;
    var a = C.arranque(p), js = a.fiscal.juros, choque = p.taxa === 'fixa' ? 0 : R.macro.choque.filter(function (c) { return p.meses <= c[0]; })[0][1];
    var q = function (tan) { return C.pmt(a.capital, tan / 1200 * (1 + js), p.meses - Math.min(n(p.carencia), p.meses - 1), Math.min(n(p.residual), a.capital)); };
    var v = Math.max(0, n(p.indexante) + n(p.spread)) + choque;
    var normal = q(C.tanEm(p, 1)), stress = p.taxa === 'fixa' ? normal : p.taxa === 'mista' ? Math.max(q(n(p.tan)), q(v)) : q(v);
    return { choque: choque, atual: (normal + n(outras)) / rendimento * 100, stress: (stress + n(outras)) / rendimento * 100, prestacaoStress: r2(stress) };
  };

  C.taegMaxima = function (p) {
    if (!C.eConsumo(p)) return null;
    var t = R.taegMax, x = t.filter(function (q) { return p.data >= q.de && p.data <= q.ate; })[0], fora = !x;
    x = x || (p.data < t[0].de ? t[0] : t[t.length - 1]);
    return { max: p.tipo === 'auto' ? x.auto[p.estado] || x.auto.usado : x.pessoal[p.destino] || x.pessoal.geral, nome: x.nome, fora: fora };
  };
})();
