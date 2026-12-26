/* Interface da calculadora MASM CAR. Estado por tipo de financiamento, guardado só neste navegador. */
(function () {
  'use strict';
  var C = window.CALC, R = window.REGRAS, $ = function (id) { return document.getElementById(id); };
  var CHAVE = 'masmcar-financiamento-v1', embebido = window.self !== window.top, app = window.MasmApp; // app: funções do telemóvel, só no APK
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var fmt = function (v, d) { return new Intl.NumberFormat('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' }).format(v); };
  var eur = function (v) { return fmt(v, 2) + '\u00a0€'; }, eur0 = function (v) { return fmt(v, 0) + '\u00a0€'; }, pct = function (v, d) { return fmt(v, d == null ? 2 : d) + '\u00a0%'; };
  var dataPt = function (iso) { return iso.split('-').reverse().join('/'); };
  var plural = function (n, a, b) { return n + ' ' + (n === 1 ? a : b); };
  var duracao = function (m) { var a = Math.floor(m / 12), r = m % 12; return [a ? plural(a, 'ano', 'anos') : '', r || !a ? plural(r, 'mês', 'meses') : ''].filter(Boolean).join(' e '); };
  var hoje = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  /* Aceita 15000 · 15.000 · 15.000,50 · 15000.5; nas percentagens o ponto é sempre decimal */
  function ler(t, u) {
    t = String(t).replace(/[\s\u00a0€%]/g, '');
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    else if (u !== '%' && /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    var v = parseFloat(t); return /^-?\d*\.?\d*$/.test(t) && isFinite(v) ? v : t === '' ? 0 : NaN;
  }

  var comum = { modo: 'prestacao', alvo: 0, perfil: 'particular', taxa: 'fixa', indexPrazo: 'm6', indexante: R.euribor.m6, spread: 2, anosFixos: 5, carencia: 0, residual: 0, comMensal: 0, segMensal: 0, segInicial: 0, segNaTaeg: true, avaliacao: 0, financiarCustos: false, rendimento: 0, outras: 0, idade: 0, exValor: 0, exMes: 12, exFreq: 'unica', exEfeito: 'prazo', exCom: 0.5 };
  var mk = function (o) { return Object.assign({}, comum, { data: hoje() }, o); };
  function inicial() {
    return { tipo: 'auto', vista: 'anual', cen: [], cli: { nome: '', bem: '', notas: '', consultor: '' }, f: {
      auto: mk({ estado: 'usado', preco: 18000, entrada: 3000, retoma: 0, despesas: 0, prazo: 84, tan: 8.9, comAbertura: 200, alvo: 250, exValor: 2000 }),
      casa: mk({ finalidade: 'hpp', jovem: false, preco: 250000, valorAval: 250000, entrada: 25000, prazo: 35, taxa: 'variavel', tan: 3.2, spread: 0.8, comAbertura: 500, avaliacao: 250, segMensal: 45, custosEscritura: 900, alvo: 1000, exValor: 10000, exFreq: 'unica' }),
      pessoal: mk({ destino: 'geral', preco: 10000, entrada: 0, prazo: 60, tan: 9.5, comAbertura: 150, alvo: 200, exValor: 1000 })
    } };
  }
  var S = inicial();
  function repor(g) {
    if (!g || !g.f) return;
    ['auto', 'casa', 'pessoal'].forEach(function (t) { var o = g.f[t] || {}; Object.keys(S.f[t]).forEach(function (k) { if (k !== 'data' && typeof o[k] === typeof S.f[t][k] && (typeof o[k] !== 'number' || isFinite(o[k]))) S.f[t][k] = o[k]; }); });
    if (S.f[g.tipo]) S.tipo = g.tipo; if (g.vista === 'mensal') S.vista = 'mensal';
    if (Array.isArray(g.cen)) S.cen = g.cen.filter(function (c) { return c && S.f[c.tipo] && c.f && c.r; }).slice(0, 4);
    Object.keys(S.cli).forEach(function (k) { if (g.cli && typeof g.cli[k] === 'string') S.cli[k] = g.cli[k]; });
  }
  try { repor(JSON.parse(localStorage.getItem(CHAVE))); } catch (e) { /* sem armazenamento */ }
  function gravar() { try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch (e) { /* idem */ } }
  var F = function () { return S.f[S.tipo]; }, casa = function () { return S.tipo === 'casa'; };
  var mesesDe = function (f, tipo) { return Math.round(tipo === 'casa' ? f.prazo * 12 : f.prazo); };

  /* ---------- Campos ---------- */
  function campos() {
    var f = F(), t = S.tipo, g = [], ad = [], cu = [], cl = [];
    var solve = f.modo;
    if (t === 'auto') {
      g.push(seg('estado', 'Viatura', [['usado', 'Usada'], ['novo', 'Nova']]), seg('perfil', 'Cliente', [['particular', 'Particular'], ['empresa', 'Empresa']]));
      if (solve !== 'montante') g.push(num('preco', 'Preço da viatura', '€', 0, 1e7, [1000, 80000, 250]));
      g.push(num('entrada', 'Entrada', '€', 0, 1e7, solve !== 'montante' && [0, Math.max(1000, f.preco), 100]), num('retoma', 'Valor da retoma', '€', 0, 1e7), num('despesas', 'Despesas a somar ao preço', '€', 0, 1e6, null, 'Registo, garantia extra, preparação'));
    } else if (t === 'casa') {
      g.push(seg('finalidade', 'Finalidade', [['hpp', 'Habitação própria'], ['sec', 'Secundária'], ['arr', 'Arrendamento']]));
      if (solve !== 'montante') g.push(num('preco', 'Preço do imóvel', '€', 0, 1e8, [50000, 1000000, 1000]));
      g.push(num('entrada', 'Entrada', '€', 0, 1e8, solve !== 'montante' && [0, Math.max(1000, f.preco), 500]));
      if (solve !== 'montante') g.push(num('valorAval', 'Valor da avaliação', '€', 0, 1e8, null, 'O banco usa o menor entre preço e avaliação'));
      if (f.finalidade === 'hpp') g.push(chk('jovem', 'Primeira casa e comprador até 35 anos (IMT Jovem)'));
    } else {
      g.push(seg('destino', 'Destino', [['geral', 'Geral, obras, consolidado'], ['especial', 'Educação, saúde, energia']]), seg('perfil', 'Cliente', [['particular', 'Particular'], ['empresa', 'Empresa']]));
      if (solve !== 'montante') g.push(num('preco', 'Montante pretendido', '€', 0, 1e7, [500, 75000, 250]));
    }
    if (solve !== 'prestacao') g.push(num('alvo', 'Prestação máxima por mês', '€', 0, 1e6, [50, casa() ? 4000 : 1500, 10]));
    if (solve !== 'prazo') g.push(casa() ? num('prazo', 'Prazo', 'anos', 1, 50, [5, 40, 1]) : num('prazo', 'Prazo', 'meses', 1, 180, [12, t === 'auto' ? 120 : 84, 6]));
    g.push(seg('taxa', 'Tipo de taxa', [['fixa', 'Fixa'], ['variavel', 'Variável']].concat(casa() ? [['mista', 'Mista']] : [])));
    if (f.taxa !== 'variavel') g.push(num('tan', f.taxa === 'mista' ? 'TAN no período fixo' : 'TAN', '%', 0, 50, [0, casa() ? 8 : 18, 0.05]));
    if (f.taxa === 'mista') g.push(num('anosFixos', 'Período fixo', 'anos', 1, 40));
    if (f.taxa !== 'fixa') g.push(sel('indexPrazo', 'Indexante', [['m3', 'Euribor a 3 meses'], ['m6', 'Euribor a 6 meses'], ['m12', 'Euribor a 12 meses']]), num('indexante', 'Valor do indexante', '%', -5, 30, null, 'Proposto: ' + R.euribor.nome), num('spread', 'Spread', '%', 0, 30));
    cu.push(num('comAbertura', 'Comissão de abertura', '€', 0, 1e5, null, 'Sem imposto; somam-se 4 % de selo'), num('comMensal', 'Comissão mensal', '€', 0, 1e3, null, 'Processamento da prestação, sem imposto'), num('segMensal', casa() ? 'Seguros de vida e multirriscos por mês' : 'Seguro do crédito por mês', '€', 0, 1e4), num('segInicial', 'Seguro pago no início', '€', 0, 1e5));
    if (casa()) cu.push(num('avaliacao', 'Avaliação do imóvel', '€', 0, 1e4), num('custosEscritura', 'Escritura e registos', '€', 0, 1e5));
    cu.push(chk('segNaTaeg', 'Seguros exigidos pelo financiador (contam para a TAEG)'));
    if (!casa()) cu.push(chk('financiarCustos', 'Juntar imposto e comissões iniciais ao crédito'));
    ad.push(date('data', 'Data do contrato'), num('carencia', 'Carência de capital', 'meses', 0, 60, null, 'Só paga juros neste período'));
    if (t !== 'pessoal') ad.push(num('residual', 'Valor residual final', '€', 0, 1e8, null, 'Pago com a última prestação'));
    cl.push(num('rendimento', 'Rendimento líquido mensal', '€', 0, 1e6), num('outras', 'Outras prestações por mês', '€', 0, 1e6), num('idade', 'Idade do titular mais velho', 'anos', 0, 110));
    return [[null, g], ['Comissões e seguros', cu], ['Data, carência e valor residual', ad]].concat(f.perfil === 'empresa' && !casa() ? [] : [['Rendimento e taxa de esforço', cl]]);
  }
  function num(id, l, u, min, max, range, ajuda) { return { t: 'num', id: id, l: l, u: u, min: min, max: max, range: range, ajuda: ajuda }; }
  function seg(id, l, ops) { return { t: 'seg', id: id, l: l, ops: ops }; }
  function sel(id, l, ops) { return { t: 'sel', id: id, l: l, ops: ops }; }
  function chk(id, l) { return { t: 'chk', id: id, l: l }; }
  function date(id, l) { return { t: 'date', id: id, l: l }; }
  function mostra(v, u) { return fmt(v, u === '%' ? (Math.round(v * 1000) % 10 ? 3 : 2) : v % 1 ? 2 : 0); }
  function botoes(k, ops, v) { return ops.map(function (o) { return '<button type="button" id="b-' + k + '-' + o[0] + '" data-k="' + k + '" data-v="' + o[0] + '" aria-pressed="' + (v === o[0]) + '">' + o[1] + '</button>'; }).join(''); }
  function htmlCampo(c) {
    var v = F()[c.id], i = 'c-' + c.id;
    if (c.t === 'seg') return '<div class="campo"><span class="rotulo">' + c.l + '</span><div class="seg" role="group" aria-label="' + c.l + '">' + botoes(c.id, c.ops, v) + '</div></div>';
    if (c.t === 'chk') return '<label class="chk"><input type="checkbox" id="' + i + '" data-c="' + c.id + '"' + (v ? ' checked' : '') + '><span>' + c.l + '</span></label>';
    if (c.t === 'sel') return '<div class="campo"><label for="' + i + '">' + c.l + '</label><div class="cx"><select id="' + i + '" data-c="' + c.id + '">' + c.ops.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div></div>';
    if (c.t === 'date') return '<div class="campo"><label for="' + i + '">' + c.l + '</label><div class="cx"><input type="date" id="' + i + '" data-c="' + c.id + '" min="2026-01-01" max="2040-12-31" value="' + esc(v) + '"></div></div>';
    return '<div class="campo"><label for="' + i + '">' + c.l + '</label><div class="cx"><input type="text" inputmode="decimal" id="' + i + '" data-c="' + c.id + '" data-u="' + c.u + '" data-min="' + c.min + '" data-max="' + c.max + '" value="' + mostra(v, c.u) + '" aria-describedby="' + i + '-s"><span>' + c.u + '</span></div>' +
      (c.range ? '<input type="range" id="' + i + '-r" data-r="' + c.id + '" aria-label="' + c.l + '" min="' + c.range[0] + '" max="' + c.range[1] + '" step="' + c.range[2] + '" value="' + v + '">' : '') + '<small id="' + i + '-s" data-ajuda="' + esc(c.ajuda || '') + '">' + esc(c.ajuda || '') + '</small></div>';
  }
  var TIPOS = [['auto', 'Automóvel'], ['casa', 'Habitação'], ['pessoal', 'Pessoal']];
  function desenhaForm() {
    var foco = document.activeElement && document.activeElement.id, abertos = [].map.call(document.querySelectorAll('#form details[open]'), function (d) { return d.id; });
    $('tipos').innerHTML = TIPOS.map(function (t) { return '<button type="button" id="t-' + t[0] + '" data-tipo="' + t[0] + '" aria-pressed="' + (S.tipo === t[0]) + '">' + t[1] + '</button>'; }).join('');
    $('form').innerHTML = '<h1>' + { auto: 'Financiamento automóvel', casa: 'Crédito à habitação', pessoal: 'Crédito pessoal' }[S.tipo] + '</h1><div class="campo"><span class="rotulo">O que quer calcular?</span><div class="seg" role="group" aria-label="O que quer calcular">' + botoes('modo', [['prestacao', 'Prestação'], ['montante', 'Quanto posso financiar'], ['prazo', 'Prazo necessário']], F().modo) + '</div></div>' +
      campos().map(function (g, i) { var h = '<div class="grelha">' + g[1].map(htmlCampo).join('') + '</div>'; return g[0] ? '<details id="d' + i + '"' + (abertos.indexOf('d' + i) >= 0 ? ' open' : '') + '><summary>' + g[0] + '</summary>' + h + '</details>' : h; }).join('') + '<div><button type="button" data-a="limpar">Repor valores de exemplo</button></div>';
    $('form-extra').innerHTML = '<div class="grelha">' + [num('exValor', 'Valor a amortizar', '€', 0, 1e8), num('exMes', 'A partir da prestação n.º', '', 1, 600), sel('exFreq', 'Repetição', [['unica', 'Uma vez'], ['anual', 'Todos os anos'], ['mensal', 'Todos os meses']]), num('exCom', 'Comissão de reembolso', '%', 0, 5, null, casa() ? 'Máximo legal: 0,5 % na taxa variável e 2 % na fixa. Confirme se é devida em 2027.' : 'Taxa fixa: até 0,5 %, ou 0,25 % no último ano. Taxa variável: sem comissão.')].map(htmlCampo).join('') + '</div>' + htmlCampo(seg('exEfeito', 'Efeito', [['prazo', 'Acabar mais cedo'], ['prestacao', 'Baixar a prestação']]));
    if (foco && $(foco) && document.activeElement !== $(foco)) $(foco).focus();
  }
  function desenhaCli() {
    $('form-cli').innerHTML = [['nome', 'Nome do cliente'], ['bem', 'Viatura, imóvel ou finalidade'], ['consultor', 'Consultor e contacto'], ['notas', 'Observações']].map(function (c) { return '<div class="campo"><label for="k-' + c[0] + '">' + c[1] + '</label><div class="cx"><input type="text" id="k-' + c[0] + '" data-cli="' + c[0] + '" maxlength="140" value="' + esc(S.cli[c[0]]) + '"></div></div>'; }).join('');
  }

  /* ---------- Cálculo ---------- */
  function params(f, tipo) {
    var soma = tipo === 'auto' ? f.preco + f.despesas - f.entrada - f.retoma : tipo === 'casa' ? f.preco - f.entrada : f.preco;
    return { tipo: tipo, perfil: tipo === 'casa' ? 'particular' : f.perfil, estado: f.estado, destino: f.destino, finalidade: f.finalidade, base: soma, meses: mesesDe(f, tipo), taxa: tipo !== 'casa' && f.taxa === 'mista' ? 'fixa' : f.taxa, tan: f.tan, indexante: f.indexante, spread: f.spread, mesesFixos: f.anosFixos * 12, data: /^\d{4}-\d\d-\d\d$/.test(f.data) ? f.data : hoje(), carencia: f.carencia, residual: tipo === 'pessoal' ? 0 : f.residual, comAbertura: f.comAbertura, comMensal: f.comMensal, segMensal: f.segMensal, segInicial: f.segInicial, segNaTaeg: f.segNaTaeg, avaliacao: tipo === 'casa' ? f.avaliacao : 0, financiarCustos: tipo !== 'casa' && f.financiarCustos };
  }
  function resolver(f, tipo) {
    var p = params(f, tipo), o = { p: p }, max = tipo === 'casa' ? 600 : 180;
    if (f.modo === 'montante') {
      p.base = C.maxBase(p, f.alvo);
      if (p.base < 1) return { erro: 'Com esta prestação e estes custos mensais não sobra valor para financiar. Aumente a prestação ou o prazo.' };
      o.preco = tipo === 'pessoal' ? p.base : Math.max(0, p.base + f.entrada + (tipo === 'auto' ? f.retoma - f.despesas : 0));
    } else o.preco = f.preco;
    if (!(p.base > 0)) return { erro: tipo === 'pessoal' ? 'Indique o montante pretendido.' : 'A entrada' + (tipo === 'auto' ? ' e a retoma cobrem' : ' cobre') + ' o preço todo: não há valor a financiar.' };
    if (f.modo === 'prazo') {
      p.meses = C.minMeses(p, f.alvo, max);
      if (!p.meses) { p.meses = max; return { erro: 'Nem em ' + duracao(max) + ' a prestação desce para ' + eur(f.alvo) + '. Com esse prazo seriam ' + eur(C.prestacao(p)) + ' por mês.' }; }
    }
    if (p.residual >= p.base) return { erro: 'O valor residual tem de ser inferior ao valor financiado.' };
    if (p.carencia >= p.meses) return { erro: 'A carência tem de ser inferior ao prazo.' };
    o.s = C.simular(p); return o;
  }

  var A = {}; // última simulação
  function calcular() {
    A = resolver(F(), S.tipo); gravar(); dicas();
    var ok = !A.erro; document.querySelectorAll('main > section:not(.palco)').forEach(function (s) { s.hidden = !ok || (s.id === 'sec-casa' && !casa()); });
    if (!ok) { $('res').innerHTML = '<div class="rot">Não é possível calcular</div><p class="erro">' + esc(A.erro) + '</p>'; $('fixa').innerHTML = '<div>Reveja os dados</div>'; $('papel').innerHTML = ''; return; }
    resultado(); checks(); if (casa()) escritura(); prazos(); extra(); plano(); cenarios(); mensagem();
  }
  function dicas() {
    var f = F(), e = $('c-entrada-s'); if (e && f.modo !== 'montante' && f.preco > 0) e.textContent = pct(f.entrada / f.preco * 100, 1) + ' do preço';
    var z = $('c-prazo-s'); if (z) z.textContent = casa() ? plural(mesesDe(f, 'casa'), 'prestação', 'prestações') : duracao(f.prazo);
    document.querySelectorAll('#form input[type=range]').forEach(function (r) { r.style.setProperty('--pc', Math.max(0, Math.min(100, (r.value - r.min) / (r.max - r.min) * 100)) + '%'); });
  }
  function partes(s) { return [['Montante recebido', s.montante, '#ffffff'], ['Juros', s.juros, '#08e858'], ['Imposto do selo', s.selo, '#4db6ff'], ['Comissões, seguros e outros', s.comissoes + s.seguros + s.outros, '#ffb84d']]; }
  function resultado() {
    var s = A.s, p = A.p, m = F().modo, l = s.linhas, pp = partes(s), tot = pp.reduce(function (t, x) { return t + x[1]; }, 0);
    var topo = m === 'montante' ? ['Pode financiar até', eur0(p.base), S.tipo === 'pessoal' ? '' : (casa() ? 'Imóvel' : 'Viatura') + ' até ' + eur0(A.preco) + ' com a entrada indicada'] : m === 'prazo' ? ['Prazo necessário', plural(p.meses, 'mês', 'meses'), p.meses > 12 ? duracao(p.meses) : ''] : ['Prestação mensal', eur(s.prestacao), ''];
    var sub = [topo[2]];
    if (m !== 'prestacao') sub.push('Prestação de ' + eur(s.prestacao));
    if (p.carencia) sub.push('Na carência: ' + eur(l[0].total));
    if (p.taxa === 'mista' && p.mesesFixos < p.meses) sub.push('Depois do período fixo: ' + eur(l[p.mesesFixos].total));
    if (p.residual) sub.push('Última prestação, com valor residual: ' + eur(l[l.length - 1].total));
    if (s.seguros + s.comissoes > s.arranque.comissao) sub.push('Inclui ' + eur(s.prestacao - s.semSeguro) + ' de seguros e comissões');
    $('res').innerHTML = '<div class="rot">' + topo[0] + '</div><div class="big">' + topo[1] + '</div>' + sub.filter(Boolean).map(function (x) { return '<div class="rot">' + x + '</div>'; }).join('') +
      '<dl><dt>TAN' + (p.taxa === 'variavel' ? ' (Euribor + spread)' : p.taxa === 'mista' ? ' inicial' : '') + '</dt><dd>' + pct(s.tan, 3) + '</dd><dt class="forte">TAEG</dt><dd class="forte">' + (s.taeg == null ? 'n/d' : pct(s.taeg, 1)) + '</dd><dt>Capital financiado</dt><dd>' + eur(s.capital) + '</dd><dt>Prestações</dt><dd>' + l.length + '</dd><dt>A pagar no início</dt><dd>' + eur(s.arranque.pagoInicio) + '</dd><dt>Custo do crédito</dt><dd>' + eur(tot - s.montante) + '</dd><dt class="forte">MTIC (total a pagar)</dt><dd class="forte">' + eur(s.mtic) + '</dd></dl>' +
      '<div class="comp" aria-hidden="true">' + pp.map(function (x) { return x[1] > 0 ? '<i style="background:' + x[2] + ';width:' + x[1] / tot * 100 + '%"></i>' : ''; }).join('') + '</div><div class="leg">' + pp.map(function (x) { return '<div><i style="background:' + x[2] + '"></i>' + x[0] + '<b>' + eur(x[1]) + '</b></div>'; }).join('') + '</div><div class="acoes"><button type="button" data-a="guardar">Guardar para comparar</button></div>';
    $('fixa').innerHTML = '<div>' + topo[0] + '<b>' + topo[1] + '</b></div><div>TAEG ' + (s.taeg == null ? 'n/d' : pct(s.taeg, 1)) + '<br>MTIC ' + eur0(s.mtic) + '</div>';
  }
  var ICO = { ok: '<path d="M7 12.5l3.2 3.2L17 9"/>', med: '<path d="M12 7v6M12 16.6v.2"/>', mau: '<path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>' };
  function checks() {
    var f = F(), p = A.p, s = A.s, k = [], tm = C.taegMaxima(p), M = R.macro.prazo;
    var add = function (e, t, d) { k.push([e, t, d]); };
    if (tm) { var tg = Math.round(s.taeg * 10) / 10; add(tg > tm.max ? 'mau' : tm.fora ? 'med' : 'ok', 'TAEG de ' + pct(tg, 1) + (tg > tm.max ? ' acima do máximo legal' : ' dentro do máximo legal'), 'Limite do Banco de Portugal: ' + pct(tm.max, 1) + ', ' + tm.nome + '.' + (tm.fora ? ' A data do contrato fica fora deste trimestre: atualize a tabela antes de usar.' : '')); }
    else if (!casa()) add('med', 'Sem limite máximo de TAEG', p.perfil === 'empresa' ? 'Os limites do Banco de Portugal só protegem consumidores. Num crédito a empresa a taxa é negociada.' : 'Acima de ' + eur0(R.limiteConsumo) + ' não se aplica o regime nacional do crédito aos consumidores. O selo muda para a tabela geral.');
    if (casa() || p.perfil !== 'empresa') {
      var idade = f.idade, lim = casa() ? (idade && idade > R.macro.idadeJovem ? M.casa : M.casaJovem) : p.tipo === 'auto' ? M.auto : p.destino === 'especial' ? null : M.pessoal;
      if (lim == null) add('med', 'Prazo máximo próprio', 'Educação, saúde e transição energética têm um limite diferente do crédito pessoal geral. Confirme com o financiador.');
      else add(p.meses > lim ? 'mau' : casa() && !idade && p.meses > M.casa ? 'med' : 'ok', p.meses > lim ? 'Prazo acima do recomendado' : 'Prazo dentro do recomendado', 'Máximo de ' + duracao(lim) + (casa() ? idade ? ' para a idade indicada.' : ' até aos 35 anos, e ' + duracao(M.casa) + ' acima dessa idade. Indique a idade para confirmar.' : '.') + (idade ? ' O titular terá cerca de ' + Math.floor(idade + p.meses / 12) + ' anos no fim.' : ''));
    }
    if (casa()) {
      var ref = f.modo === 'montante' ? A.preco : Math.min(f.preco, f.valorAval || f.preco), ltv = p.base / ref * 100, ml = f.finalidade === 'hpp' ? R.macro.ltv.hpp : R.macro.ltv.outra, gar = ltv > ml && ltv <= 100 && f.jovem;
      add(ltv <= ml + 1e-9 ? 'ok' : gar ? 'med' : 'mau', 'Financiamento de ' + pct(ltv, 1) + ' do valor', 'Limite recomendado de ' + ml + ' %.' + (ltv > ml ? gar ? ' Só com a garantia pública para jovens, se cumprir as condições.' : ' Faltam ' + eur0(p.base - ref * ml / 100) + ' de entrada.' : ''));
    }
    if (casa() || p.perfil !== 'empresa') {
      var d = C.esforco(p, f.rendimento, f.outras);
      if (!d) add('med', 'Taxa de esforço por calcular', 'Preencha o rendimento líquido em «Rendimento e taxa de esforço».');
      else add(d.stress > R.macro.dsti ? 'mau' : d.stress > 35 ? 'med' : 'ok', 'Taxa de esforço de ' + pct(d.atual, 1), (d.choque ? 'Com a taxa ' + fmt(d.choque, 1) + ' p.p. mais alta: ' + pct(d.stress, 1) + '. ' : '') + 'Limite recomendado de ' + R.macro.dsti + ' %.' + (d.stress > 35 && d.stress <= R.macro.dsti ? ' A margem até ao limite é curta.' : ''));
    }
    if (p.taxa !== 'fixa' && p.meses > 12) { var alta = C.prestacao(Object.assign({}, p, { indexante: p.indexante + 1, taxa: 'variavel' })); add('med', 'Risco de subida da Euribor', 'Mais 1 p.p. levaria a prestação variável para ' + eur(alta) + '.'); }
    $('checks').innerHTML = k.map(function (c) { return '<div class="ck ' + c[0] + '"><b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="' + { ok: 'Cumpre', med: 'Atenção', mau: 'Não cumpre' }[c[0]] + '"><circle cx="12" cy="12" r="10"/>' + ICO[c[0]] + '</svg>' + esc(c[1]) + '</b><p>' + esc(c[2]) + '</p></div>'; }).join('');
  }
  function custosCasa() {
    var f = F(), i = C.imt(A.preco, { finalidade: f.finalidade, jovem: f.jovem, data: A.p.data });
    var l = [['Entrada', A.preco - A.p.base], ['IMT', i.imt], ['Selo da compra', i.selo], ['Selo do crédito', A.s.arranque.seloCapital], ['Comissões, avaliação e seguros', A.s.arranque.comissao + A.s.arranque.outros], ['Escritura e registos', f.custosEscritura]];
    return { l: l, t: l.reduce(function (t, x) { return t + x[1]; }, 0), prov: i.provisorio };
  }
  function barras(l) { var m = Math.max.apply(null, l.map(function (x) { return x[1]; }).concat(1)); return '<div class="bl">' + l.map(function (x) { return '<div><span>' + x[0] + '</span><b>' + eur0(x[1]) + '</b><i style="width:' + Math.max(0, x[1]) / m * 100 + '%"></i></div>'; }).join('') + '</div>'; }
  function escritura() { var c = custosCasa(); $('escritura').innerHTML = '<div><div class="num">' + eur0(c.t) + '</div><p class="nota">Capital próprio para comprar por ' + eur0(A.preco) + '. IMT do continente' + (c.prov ? ', escalões de 2027 a confirmar na publicação oficial' : '') + '. O sinal pago no contrato-promessa já faz parte da entrada.</p></div>' + barras(c.l); }
  function prazos() {
    var p = A.p, lista = (casa() ? [15, 20, 25, 30, 35, 40].map(function (a) { return a * 12; }) : S.tipo === 'auto' ? [36, 48, 60, 72, 84, 96, 108, 120] : [12, 24, 36, 48, 60, 72, 84]);
    if (lista.indexOf(p.meses) < 0) lista.push(p.meses);
    var d = lista.filter(function (m) { return m > p.carencia; }).sort(function (a, b) { return a - b; }).map(function (m) { var s = C.simular(Object.assign({}, p, { meses: m })); return { m: m, s: s, c: s.mtic - s.montante }; }), mx = Math.max.apply(null, d.map(function (x) { return x.c; }).concat(0.01));
    $('prazos').innerHTML = d.map(function (x) { return '<button type="button" class="pz" id="pz-' + x.m + '" data-prazo="' + x.m + '" aria-pressed="' + (x.m === p.meses) + '"><span><b>' + (casa() && x.m % 12 === 0 ? x.m / 12 + ' anos' : x.m + ' meses') + '</b></span><span>' + eur(x.s.prestacao) + '</span><span><i style="width:' + x.c / mx * 100 + '%"></i></span><span>Custo ' + eur0(x.c) + '</span></button>'; }).join('');
    $('sens').innerHTML = p.taxa === 'fixa' ? '' : '<h3>Se a Euribor mudar (prestação na fase variável)</h3><div class="st">' + [-1, -0.5, 0, 0.5, 1, 2, 3].map(function (v) { return '<div' + (v ? '' : ' class="at"') + '>Euribor ' + pct(p.indexante + v, 2) + '<b>' + eur(C.prestacao(Object.assign({}, p, { taxa: 'variavel', indexante: p.indexante + v }))) + '</b></div>'; }).join('') + '</div>';
  }
  function dadosExtra() { var f = F(); return { valor: f.exValor, mes: Math.max(1, Math.round(f.exMes)), freq: f.exFreq, efeito: f.exEfeito, comissao: f.exCom }; }
  function extra() {
    var e = dadosExtra(); A.x = null;
    if (!(e.valor > 0) || e.mes >= A.p.meses) { $('extra').innerHTML = '<p class="nota">Indique um valor e uma prestação anterior ao fim do contrato.</p>'; return; }
    var r = A.x = C.comparaExtra(A.p, e);
    $('extra').innerHTML = '<div class="nota">' + (r.poupancaLiquida >= 0 ? 'Poupança depois da comissão' : 'Custo depois da comissão') + '</div><div class="num">' + eur(Math.abs(r.poupancaLiquida)) + '</div><dl><dt>Total amortizado</dt><dd>' + eur(r.amortizado) + '</dd><dt>Juros e imposto evitados</dt><dd>' + eur(r.poupancaJuros) + '</dd><dt>Comissão com selo</dt><dd>' + eur(r.comissao) + '</dd>' + (r.mesesPoupados > 0 ? '<dt>Termina mais cedo</dt><dd>' + duracao(r.mesesPoupados) + '</dd>' : '') + (e.efeito === 'prestacao' && r.novaPrestacao ? '<dt>Prestação após a primeira amortização</dt><dd>' + eur(r.novaPrestacao) + '</dd>' : '') + '</dl>';
  }
  function anual(l) { var o = []; l.forEach(function (x) { var a = Math.floor((x.n - 1) / 12); var y = o[a] || (o[a] = { n: a + 1, total: 0, capital: 0, juros: 0, selo: 0, outros: 0 }); y.total += x.total; y.capital += x.capital; y.juros += x.juros; y.selo += x.selo; y.outros += x.seguro + x.comissao; y.saldo = x.saldo; }); return o; }
  function tabela(ls, an) { return '<table><thead><tr><th>' + (an ? 'Ano' : 'N.º e data') + '</th><th>Total</th><th>Capital</th><th>Juros</th><th>Selo</th><th>Seguros e comissões</th><th>Em dívida</th></tr></thead><tbody>' + ls.map(function (x) { return '<tr><td>' + (an ? x.n : x.n + ' · ' + dataPt(x.data)) + '</td><td>' + [x.total, x.capital, x.juros, x.selo, an ? x.outros : x.seguro + x.comissao, x.saldo].map(eur).join('</td><td>') + '</td></tr>'; }).join('') + '</tbody></table>'; }
  function plano() {
    $('vista').innerHTML = botoes('vista', [['anual', 'Por ano'], ['mensal', 'Por mês']], S.vista);
    $('plano').innerHTML = S.vista === 'anual' ? tabela(anual(A.s.linhas), true) : tabela(A.s.linhas); grafico();
  }
  function grafico() {
    var svg = $('graf'), W = svg.clientWidth, H = 240, L = 88, B = 26, T = 12; if (!W || !A.s) return;
    var l = A.s.linhas, N = l.length, mx = A.s.capital, X = function (n) { return L + n / N * (W - L - 12); }, Y = function (v) { return T + (1 - v / mx) * (H - T - B); };
    var cam = function (a) { return 'M' + X(0) + ' ' + Y(mx) + a.map(function (x) { return 'L' + X(x.n).toFixed(1) + ' ' + Y(x.saldo).toFixed(1); }).join(''); };
    var passo = [1, 2, 3, 6, 12, 24, 60, 120].filter(function (q) { return N / q <= Math.max(2, W / 95); })[0] || 120, h = '';
    [0, 0.5, 1].forEach(function (q) { h += '<line x1="' + L + '" x2="' + W + '" y1="' + Y(mx * q) + '" y2="' + Y(mx * q) + '" stroke="var(--linha)"/><text x="' + (L - 8) + '" y="' + (Y(mx * q) + 4) + '" text-anchor="end">' + eur0(mx * q) + '</text>'; });
    for (var n = 0; n <= N; n += passo) h += '<text x="' + X(n) + '" y="' + (H - 5) + '" text-anchor="' + (!n ? 'start' : X(n) > W - 30 ? 'end' : 'middle') + '">' + (n === 0 ? 'Início' : n % 12 ? n + ' m' : n / 12 + (n === 12 ? ' ano' : ' anos')) + '</text>';
    h += '<path d="' + cam(l) + 'L' + X(N) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(0) + 'Z" fill="#08e858" opacity=".22"/><path d="' + cam(l) + '" fill="none" stroke="var(--vtxt)" stroke-width="3" stroke-linejoin="round"/>';
    if (A.x) h += '<path d="' + cam(A.x.linhas) + '" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 5"/>';
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.innerHTML = h + '<g id="mira"></g>';
    A.g = { X: X, Y: Y, L: L, W: W, N: N, H: H, B: B, T: T }; nota(null);
  }
  function nota(n) {
    var l = n && A.s.linhas[n - 1], x = n && A.x && A.x.linhas[n - 1];
    $('graf-nota').textContent = l ? 'Após a prestação ' + n + ' (' + dataPt(l.data) + '): ' + eur(l.saldo) + ' em dívida' + (A.x ? '; com amortização, ' + eur(x ? x.saldo : 0) : '') + '.' : 'Área verde: capital em dívida no plano normal.' + (A.x ? ' Linha tracejada: com a amortização antecipada.' : '');
    if ($('mira')) $('mira').innerHTML = l ? '<line x1="' + A.g.X(n) + '" x2="' + A.g.X(n) + '" y1="' + A.g.T + '" y2="' + (A.g.H - A.g.B) + '" stroke="var(--suave)"/><circle cx="' + A.g.X(n) + '" cy="' + A.g.Y(l.saldo) + '" r="5" fill="var(--vtxt)"/>' : '';
  }
  $('graf').addEventListener('pointermove', function (e) { if (!A.g) return; var b = this.getBoundingClientRect(); nota(Math.max(1, Math.min(A.g.N, Math.round((e.clientX - b.left - A.g.L) / (A.g.W - A.g.L - 12) * A.g.N)))); });
  $('graf').addEventListener('pointerleave', function () { if (A.g) nota(null); });

  function cenarios() {
    var c = S.cen, min = function (k) { return Math.min.apply(null, c.map(function (x) { return x.r[k]; })); };
    if (!c.length) { $('cenarios').innerHTML = '<p class="nota">Guarde até quatro propostas, por exemplo de financeiras ou bancos diferentes, para as ver lado a lado.</p>'; return; }
    var dd = function (k, x, f) { return '<dd' + (c.length > 1 && x.r[k] === min(k) ? ' class="melhor"' : '') + '>' + f(x.r[k]) + '</dd>'; };
    $('cenarios').innerHTML = '<div class="cn">' + c.map(function (x, i) { return '<article><input id="cn-' + i + '" data-cen="' + i + '" maxlength="40" aria-label="Nome do cenário ' + (i + 1) + '" value="' + esc(x.nome) + '"><div class="num">' + eur(+x.r.prestacao) + '</div><dl><dt>Financiado</dt><dd>' + eur0(+x.r.capital) + '</dd><dt>Prazo</dt><dd>' + (+x.r.meses) + ' meses</dd><dt>TAN</dt>' + dd('tan', x, pct) + '<dt>TAEG</dt>' + dd('taeg', x, function (v) { return pct(+v, 1); }) + '<dt>Custo do crédito</dt>' + dd('custo', x, eur0) + '<dt>MTIC</dt>' + dd('mtic', x, eur0) + '</dl><div class="acoes"><button type="button" data-a="abrir" data-i="' + i + '">Abrir</button><button type="button" data-a="apagar" data-i="' + i + '">Apagar</button></div></article>'; }).join('') + '</div>' + (c.length > 1 ? '<p class="nota">A verde, o valor mais baixo. Compare a TAEG e o MTIC só entre propostas com o mesmo montante e prazo.</p>' : '');
  }
  var LEGAL = 'Simulação meramente indicativa, sem valor contratual. Não constitui proposta nem aprovação de crédito e não substitui a ficha de informação normalizada do financiador. Taxas, comissões e seguros dependem da análise da instituição de crédito.';
  function resumo() {
    var s = A.s, p = A.p, o = [];
    if (S.tipo !== 'pessoal') o.push([casa() ? 'Preço do imóvel' : 'Preço da viatura', eur(A.preco)], ['Entrada', eur(F().entrada)]);
    if (S.tipo === 'auto' && F().retoma) o.push(['Retoma', eur(F().retoma)]);
    if (S.tipo === 'auto' && F().despesas) o.push(['Despesas', eur(F().despesas)]);
    o.push(['Capital financiado', eur(s.capital)], ['Prazo', p.meses + ' meses'], ['Taxa', { fixa: 'fixa', variavel: 'variável', mista: 'mista' }[p.taxa]], ['TAN', pct(s.tan, 3)], ['TAEG', s.taeg == null ? 'n/d' : pct(s.taeg, 1)], ['MTIC', eur(s.mtic)]);
    if (p.residual) o.push(['Valor residual final', eur(p.residual)]);
    if (s.arranque.pagoInicio) o.push(['Imposto e custos iniciais', eur(s.arranque.pagoInicio)]);
    if (casa()) o.push(['Capital próprio na escritura', eur(custosCasa().t)]);
    return o;
  }
  function mensagem() {
    var c = S.cli, t = ['MASM CAR | Simulação de financiamento'];
    if (c.nome) t.push('Cliente: ' + c.nome); if (c.bem) t.push(c.bem);
    t.push('', 'Prestação mensal: ' + eur(A.s.prestacao)); resumo().forEach(function (x) { t.push(x[0] + ': ' + x[1]); });
    if (c.notas) t.push('', c.notas); if (c.consultor) t.push('', c.consultor);
    t.push('', 'Simulação de ' + dataPt(hoje()) + '. ' + LEGAL); $('msg').value = t.join('\n').replace(/\u00a0/g, ' ');
  }
  function papel() {
    var c = S.cli, s = A.s, margem = '<i></i>', fora = /^(TAEG|MTIC)$/;
    $('papel').innerHTML = '<div class="mt">' + margem + '</div><div class="mb">' + margem + '</div><div class="corpo"><div>' +
      '<header><img src="' + $('logo').src + '" alt="MASM CAR"><span>' + dataPt(hoje()) + (c.consultor ? '<br>' + esc(c.consultor) : '') + '</span></header>' +
      '<h1>Simulação de ' + { auto: 'financiamento automóvel', casa: 'crédito à habitação', pessoal: 'crédito pessoal' }[S.tipo] + '</h1>' + [c.nome, c.bem].filter(Boolean).map(function (x) { return '<p class="cl">' + esc(x) + '</p>'; }).join('') +
      '<div class="p"><div><span>Prestação mensal</span><b>' + eur(s.prestacao) + '</b></div><div><span>TAEG</span><em>' + (s.taeg == null ? 'n/d' : pct(s.taeg, 1)) + '</em></div><div><span>Total a pagar (MTIC)</span><em>' + eur(s.mtic) + '</em></div></div>' +
      '<dl>' + resumo().filter(function (x) { return !fora.test(x[0]); }).map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl>' + (c.notas ? '<h2>Observações</h2><p class="cl">' + esc(c.notas) + '</p>' : '') +
      '<h2>Plano de pagamentos por ano</h2>' + tabela(anual(s.linhas), true) + '<p class="legal">' + LEGAL + '</p></div></div>';
  }
  window.addEventListener('beforeprint', function () { if (A.s) papel(); });

  /* ---------- Interação ---------- */
  var tAviso; function aviso(t) { $('aviso').textContent = t; $('aviso').classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(function () { $('aviso').classList.remove('on'); }, 2600); }
  function copiar() { if (app) { app.copiar($('msg').value); return aviso('Texto copiado'); } var m = $('msg'), ok = function () { aviso('Texto copiado'); }, alt = function () { m.focus(); m.select(); try { if (document.execCommand('copy')) return ok(); } catch (e) { /* segue */ } aviso('Texto selecionado: copie com Ctrl+C'); }; if (navigator.clipboard) navigator.clipboard.writeText(m.value).then(ok, alt); else alt(); }
  function csv() {
    var n = function (v) { return v.toFixed(2).replace('.', ','); }, t = ['N.º;Data;Total;Capital;Juros;Imposto do selo;Seguro;Comissão;Capital em dívida'].concat(A.s.linhas.map(function (x) { return [x.n, dataPt(x.data)].concat([x.total, x.capital, x.juros, x.selo, x.seguro, x.comissao, x.saldo].map(n)).join(';'); })).join('\r\n');
    if (app) return app.guardar('masmcar-plano-pagamentos.csv', '\ufeff' + t);
    var a = document.createElement('a'), u = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv;charset=utf-8' })); a.href = u; a.download = 'masmcar-plano-pagamentos.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
  }
  var acoes = {
    guardar: function () { if (!A.s) return; if (S.cen.length >= 4) return aviso('Já tem quatro cenários. Apague um primeiro.'); var s = A.s; S.cen.push({ nome: TIPOS.filter(function (t) { return t[0] === S.tipo; })[0][1] + ' ' + (S.cen.length + 1), tipo: S.tipo, f: Object.assign({}, F()), r: { prestacao: s.prestacao, capital: s.capital, meses: A.p.meses, tan: s.tan, taeg: s.taeg || 0, custo: s.custo, mtic: s.mtic } }); gravar(); cenarios(); aviso('Cenário guardado'); },
    abrir: function (b) { var c = S.cen[b.dataset.i]; S.tipo = c.tipo; Object.assign(S.f[c.tipo], c.f); tudo(); window.scrollTo(0, 0); },
    apagar: function (b) { S.cen.splice(b.dataset.i, 1); gravar(); cenarios(); },
    limpar: function () { S.f[S.tipo] = inicial().f[S.tipo]; tudo(); aviso('Valores de exemplo repostos'); },
    copiar: copiar, csv: csv, partilhar: function () { app.partilhar($('msg').value); },
    imprimir: function () { if (!app) return window.print(); papel(); var i = document.querySelector('#papel img'), ir = function () { app.imprimir('MASM CAR - Simulação'); }; i.decode ? i.decode().then(ir, ir) : ir(); }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.a) acoes[d.a](b);
    else if (d.tipo) { S.tipo = d.tipo; tudo(); }
    else if (d.prazo) { F().prazo = casa() ? d.prazo / 12 : +d.prazo; F().modo = 'prestacao'; tudo(); if ($('pz-' + d.prazo)) $('pz-' + d.prazo).focus({ preventScroll: true }); }
    else if (d.k === 'vista') { S.vista = d.v; gravar(); plano(); }
    else if (d.k) { F()[d.k] = d.v; if (d.k === 'taxa' || d.k === 'exEfeito') { if (d.k === 'taxa') F().exCom = casa() ? (d.v === 'variavel' ? 0.5 : 2) : d.v === 'variavel' ? 0 : 0.5; } tudo(); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target, d = t.dataset;
    if (d.cli) { S.cli[d.cli] = t.value; gravar(); if (A.s) mensagem(); return; }
    if (d.cen) { S.cen[d.cen].nome = t.value; gravar(); return; }
    if (d.r) { F()[d.r] = +t.value; var x = $('c-' + d.r); x.value = mostra(+t.value, x.dataset.u); valida(x, true); return calcular(); }
    if (!d.c) return;
    if (t.type === 'checkbox') { F()[d.c] = t.checked; return calcular(); }
    if (t.tagName === 'SELECT') { F()[d.c] = t.value; if (d.c === 'indexPrazo') { F().indexante = R.euribor[t.value]; $('c-indexante').value = mostra(F().indexante, '%'); } return calcular(); }
    if (t.type === 'date') { if (t.value >= t.min && t.value <= t.max) { F().data = t.value; calcular(); } return; }
    if (valida(t)) { var v = ler(t.value, d.u); if (/^(carencia|exMes|idade|prazo|anosFixos)$/.test(d.c)) v = Math.round(v); F()[d.c] = v; var r = $('c-' + d.c + '-r'); if (r) r.value = v; calcular(); }
  });
  function valida(t, ok) {
    var v = ler(t.value, t.dataset.u), min = +t.dataset.min, max = +t.dataset.max, m = ok ? '' : isNaN(v) ? 'Escreva um número' : v < min || v > max ? 'Entre ' + fmt(min, 0) + ' e ' + fmt(max, 0) : '', s = $(t.id + '-s');
    t.setAttribute('aria-invalid', !!m); s.classList.toggle('mau', !!m); s.textContent = m || s.dataset.ajuda; return !m;
  }
  document.addEventListener('focusin', function (e) { if (e.target.dataset && e.target.dataset.u != null) e.target.select(); });
  document.addEventListener('focusout', function (e) {
    var t = e.target, d = t.dataset; if (!d || d.u == null || !document.contains(t)) return;
    t.value = mostra(F()[d.c], d.u); valida(t, true); dicas(); // repõe o último valor válido
    if (d.c === 'preco' && $('c-entrada-r')) { $('c-entrada-r').max = Math.max(1000, F().preco); $('c-entrada-r').value = F().entrada; dicas(); }
  });
  document.addEventListener('submit', function (e) { e.preventDefault(); });
  function tudo() { desenhaForm(); calcular(); }

  if (embebido) document.querySelectorAll('.so-local').forEach(function (b) { b.hidden = true; });
  if (app) {
    document.querySelectorAll('.so-app').forEach(function (b) { b.hidden = false; });
    if (!(window.CSS && CSS.supports('color', 'light-dark(#fff,#000)'))) setTimeout(function () { aviso('Atualize o «Android System WebView» na Play Store para ver as cores corretas'); }, 500);
  }
  $('rodape').innerHTML = '<p>' + LEGAL + '</p><p>Parâmetros recolhidos em ' + dataPt(R.recolha) + ': TAEG máximas até ' + dataPt(R.taegMax[R.taegMax.length - 1].ate) + ', Euribor (' + R.euribor.nome + '), IMT do continente para 2026 e 2027, Recomendação Macroprudencial 1/2026. Os dados ficam só neste ' + (app ? 'telemóvel.</p><p>Versão ' + esc(app.versao()) : 'navegador.') + '</p>';
  desenhaCli(); tudo();
  var ro = new ResizeObserver(grafico); ro.observe($('graf'));
})();
