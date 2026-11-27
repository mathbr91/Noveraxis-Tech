/* Noveraxis Stand — ecrãs. Cada rota devolve {title, html, actions, mount}. */
(function () {
  'use strict';
  var NX = window.NX, U = NX.util, UI = NX.ui, S = NX.store, L = NX.standLogic, A = NX.auth, App = NX.app, esc = U.esc;
  var R = NX.standRoutes = {};

  function fin() { return A.can('financeiro'); }
  function byId(list) { var m = {}; list.forEach(function (x) { m[x.id] = x; }); return m; }
  function userName(id) { var u = A.tenant().users.find(function (x) { return x.id === id; }); return u ? u.nome : '—'; }
  function estadoBadge(v) { var e = L.ESTADOS[v.estado]; return UI.badge(e[0], e[1]); }
  function vehCell(v) { return '<div class="nx-veh">' + UI.carStage(v, 'thumb') + '<div><b>' + esc(L.nomeViatura(v)) + '</b><span class="nx-muted nx-small">' + esc(v.versao) + ' · ' + esc(v.matricula) + '</span></div></div>'; }
  function person(nome, sub) { return '<div class="nx-person">' + UI.avatar(nome, 'sm') + '<span><b>' + esc(nome) + '</b>' + (sub ? '<span class="nx-muted nx-small">' + esc(sub) + '</span>' : '') + '</span></div>'; }
  function kEur(n) { return (n / 1000).toLocaleString('pt-PT', { maximumFractionDigits: 1 }) + ' k€'; }
  function money(n, signed) { return '<span class="nx-num' + (signed ? (n >= 0 ? ' nx-pos' : ' nx-neg') : '') + '">' + U.eur(n) + '</span>'; }
  function quando(iso, hoje) { var d = U.days(hoje, iso); return d === 0 ? 'Hoje' : d === 1 ? 'Amanhã' : d === -1 ? 'Ontem' : U.fmtDate(iso).slice(0, 5); }
  var COMB = ['Diesel', 'Gasolina', 'Híbrido', 'Elétrico', 'GPL'], CORES = ['Branco', 'Preto', 'Cinzento', 'Prata', 'Azul', 'Vermelho', 'Verde'];

  /* Alertas partilhados entre o painel e o sino da barra superior */
  NX.standAlerts = function () {
    var hoje = U.today(), stock = S.list('viaturas').filter(L.emStock), out = [];
    stock.filter(function (v) { return L.diasStock(v, hoje) > 90; }).forEach(function (v) { out.push({ tone: 'crit', href: 'viatura-' + v.id, title: L.nomeViatura(v) + ' há ' + L.diasStock(v, hoje) + ' dias em stock', text: fin() ? U.eur(L.custo(v)) + ' de capital parado. Rever preço ou canal de venda.' : 'Viatura parada. Reforçar divulgação.' }); });
    S.list('leads').filter(function (l) { return L.FASES_ATIVAS.indexOf(l.fase) >= 0 && l.proximaData && l.proximaData < hoje; }).forEach(function (l) { out.push({ tone: 'warn', href: 'leads', title: 'Contacto em atraso: ' + l.nome, text: l.proximaAcao + ' — previsto para ' + U.fmtDate(l.proximaData) }); });
    stock.filter(function (v) { return v.estado === 'preparacao' && L.diasStock(v, hoje) > 15; }).forEach(function (v) { out.push({ tone: 'warn', href: 'viatura-' + v.id, title: L.nomeViatura(v) + ' em preparação há ' + L.diasStock(v, hoje) + ' dias', text: 'Ainda não está à venda.' }); });
    stock.filter(function (v) { return v.inspecaoAte && U.days(hoje, v.inspecaoAte) <= 30; }).forEach(function (v) { out.push({ tone: 'info', href: 'viatura-' + v.id, title: 'Inspeção de ' + L.nomeViatura(v) + ' termina a ' + U.fmtDate(v.inspecaoAte), text: 'Matrícula ' + v.matricula }); });
    return out;
  };
  NX.standSearch = function (q) {
    var out = [];
    S.list('viaturas').forEach(function (v) { if ((v.marca + ' ' + v.modelo + ' ' + v.versao + ' ' + v.matricula).toLowerCase().indexOf(q) >= 0) out.push({ icon: 'carro', href: 'viatura-' + v.id, label: L.nomeViatura(v), sub: v.matricula + ' · ' + L.ESTADOS[v.estado][0] + ' · ' + U.eur(v.precoVenda) }); });
    S.list('leads').forEach(function (l) { if (l.nome.toLowerCase().indexOf(q) >= 0) out.push({ icon: 'leads', href: 'leads', label: l.nome, sub: 'Lead · ' + l.origem }); });
    S.list('clientes').forEach(function (c) { if (c.nome.toLowerCase().indexOf(q) >= 0) out.push({ icon: 'clientes', href: 'clientes', label: c.nome, sub: 'Cliente · ' + (c.localidade || c.telefone || '') }); });
    return out;
  };

  /* ================= Painel ================= */
  var metrica = 'fat';
  R.painel = { render: function () {
    var hoje = U.today(), mes = U.monthKey(hoje), u = A.user(), hora = new Date().getHours();
    var viaturas = S.list('viaturas'), vendas = S.list('vendas'), leads = S.list('leads'), vm = byId(viaturas), cm = byId(S.list('clientes'));
    var stock = viaturas.filter(L.emStock), ativos = leads.filter(function (l) { return L.FASES_ATIVAS.indexOf(l.fase) >= 0; });
    var atrasados = ativos.filter(function (l) { return l.proximaData && l.proximaData < hoje; }), alertas = NX.standAlerts();
    function liq(s) { return vm[s.viaturaId] ? L.resultado(vm[s.viaturaId], s.precoFinal).liquida : 0; }
    var meses = []; for (var i = 5; i >= 0; i--) meses.push(U.monthKey(U.addMonths(hoje.slice(0, 8) + '01', -i)));
    var porMes = meses.map(function (k) { var vs = vendas.filter(function (s) { return U.monthKey(s.data) === k; }); return { k: k, n: vs.length, fat: U.sum(vs, function (s) { return s.precoFinal; }), mar: U.sum(vs, liq) }; });
    var m0 = porMes[5], m1 = porMes[4], dN = m0.n - m1.n, dM = m1.mar ? (m0.mar - m1.mar) / Math.abs(m1.mar) : 0;
    var vendidas = viaturas.filter(function (v) { return v.estado === 'vendido'; }), rot = vendidas.length ? Math.round(U.sum(vendidas, function (v) { return L.diasStock(v, hoje); }) / vendidas.length) : 0;

    var kpis = [UI.kpi({ icon: 'carro', label: 'Viaturas em stock', value: stock.length, count: stock.length, sub: 'Valor de venda <b class="nx-num">' + U.eur(U.sum(stock, function (v) { return v.precoVenda; })) + '</b>' })];
    if (fin()) kpis.push(UI.kpi({ icon: 'cofre', tone: 'violet', label: 'Capital investido', value: U.eur(U.sum(stock, L.custo)), count: U.sum(stock, L.custo), fmt: 'eur', sub: 'Compra + preparação do stock' }));
    kpis.push(UI.kpi({ icon: 'vendas', tone: 'ok', label: 'Vendas este mês', value: m0.n, count: m0.n, trend: { dir: dN > 0 ? 'up' : dN < 0 ? 'down' : '', text: dN === 0 ? '= mês anterior' : (dN > 0 ? '▲ +' : '▼ ') + dN + ' vs. mês anterior' }, sub: fin() ? '<b class="nx-num">' + U.eur(m0.fat) + '</b> faturados' : 'Unidades entregues', spark: porMes.map(function (x) { return x.n; }) }));
    if (fin()) kpis.push(UI.kpi({ icon: 'tendencia', tone: 'ok', label: 'Margem líquida do mês', value: U.eur(m0.mar), count: m0.mar, fmt: 'eur', trend: m1.mar ? { dir: dM >= 0 ? 'up' : 'down', text: (dM >= 0 ? '▲ +' : '▼ ') + U.pct(dM).replace(' %', '%') } : null, sub: m0.fat ? U.pct(m0.mar / m0.fat) + ' da faturação, após IVA' : 'Sem vendas este mês', spark: porMes.map(function (x) { return x.mar; }) }));
    kpis.push(UI.kpi({ icon: 'leads', tone: 'info', label: 'Leads ativos', value: ativos.length, count: ativos.length, sub: atrasados.length ? '<span class="nx-late">' + atrasados.length + ' com contacto em atraso</span>' : 'Todos em dia' }));
    kpis.push(UI.kpi({ icon: 'relogio', tone: 'warn', label: 'Rotação média', value: rot + ' dias', count: rot, suffix: ' dias', sub: 'Tempo em stock até à venda' }));

    function chart() {
      var M = { fat: ['Faturação', function (x) { return x.fat; }, kEur], mar: ['Margem líquida', function (x) { return x.mar; }, kEur], n: ['Unidades', function (x) { return x.n; }, function (n) { return String(Math.round(n * 10) / 10).replace('.', ','); }] }[fin() ? metrica : 'n'];
      return UI.barChart(porMes.map(function (x) { return { label: U.monthLabel(x.k), value: M[1](x), tip: U.monthLabel(x.k) + '\nUnidades: ' + x.n + (fin() ? '\nFaturação: ' + U.eur(x.fat) + '\nMargem líquida: ' + U.eur(x.mar) : '') }; }), M[2]);
    }
    var est = { disponivel: 0, reservado: 0, preparacao: 0 }; stock.forEach(function (v) { est[v.estado]++; });
    var donut = UI.donut([{ label: 'Disponíveis', value: est.disponivel, color: 'var(--ok)' }, { label: 'Reservadas', value: est.reservado, color: 'var(--info)' }, { label: 'Em preparação', value: est.preparacao, color: 'var(--warn)' }], String(stock.length), 'em stock');

    var agenda = ativos.filter(function (l) { return l.proximaData; }).sort(function (a, b) { return a.proximaData < b.proximaData ? -1 : 1; }).slice(0, 5).map(function (l) { var late = l.proximaData < hoje;
      return '<a class="nx-spread" href="#leads" style="text-decoration:none;color:inherit;flex-wrap:nowrap">' + person(l.nome, l.proximaAcao) + '<span class="nx-badge plain ' + (late ? 'crit' : l.proximaData === hoje ? 'warn' : '') + '">' + quando(l.proximaData, hoje) + '</span></a>'; }).join('');
    var eq = A.tenant().users.map(function (x) { var vs = vendas.filter(function (s) { return s.vendedorId === x.id; }); return { nome: x.nome, n: vs.length, fat: U.sum(vs, function (s) { return s.precoFinal; }) }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; });
    var topN = eq.length ? eq[0].n : 1, equipa = eq.map(function (x) { return '<div><div class="nx-spread" style="flex-wrap:nowrap;margin-bottom:8px">' + person(x.nome, x.n + ' vendas em 6 meses') + (fin() ? '<b class="nx-num">' + U.eur(x.fat) + '</b>' : '') + '</div>' + UI.progress(x.n / topN * 100) + '</div>'; }).join('');

    var faixas = [0, 0, 0, 0], faixasVal = [0, 0, 0, 0];
    stock.forEach(function (v) { var f = L.faixaStock(L.diasStock(v, hoje)); faixas[f]++; faixasVal[f] += L.custo(v); });
    var maxF = Math.max.apply(null, faixas.concat([1])), corF = ['var(--ok)', 'var(--info)', 'var(--warn)', 'var(--crit)'];
    var aging = L.FAIXAS.map(function (lab, i) { return '<div class="nx-hbar" data-tip="' + esc(lab + ': ' + faixas[i] + ' viaturas' + (fin() ? '\nCapital: ' + U.eur(faixasVal[i]) : '')) + '"><span class="nx-small">' + lab + '</span>' + UI.progress(faixas[i] / maxF * 100, corF[i]) + '<b class="nx-num">' + faixas[i] + '</b></div>'; }).join('');
    var ult = vendas.slice().sort(function (a, b) { return a.data < b.data ? 1 : -1; }).slice(0, 5).map(function (s) { var v = vm[s.viaturaId], c = cm[s.clienteId];
      return '<tr data-href="venda-' + s.id + '"><td>' + (v ? vehCell(v) : '—') + '</td><td>' + esc(c ? c.nome : '—') + '</td><td class="nx-num nx-muted">' + U.fmtDate(s.data) + '</td><td class="r"><b>' + money(s.precoFinal) + '</b></td></tr>'; }).join('');

    return { title: 'Painel', html:
      '<section class="nx-hero"><div><span class="nx-hero-eyebrow">' + esc(S.settings().nome) + '</span><h2>' + (hora < 12 ? 'Bom dia' : hora < 20 ? 'Boa tarde' : 'Boa noite') + ', ' + esc(u.nome.split(' ')[0]) + '</h2>' +
      '<p>' + stock.length + ' viaturas em stock e ' + m0.n + ' vendas este mês' + (fin() ? ', com ' + U.eur(m0.mar) + ' de margem líquida' : '') + '. ' + (atrasados.length ? atrasados.length + ' contactos aguardam resposta.' : 'Todos os contactos estão em dia.') + '</p>' +
      '<div class="nx-row"><a class="nx-btn is-solid" href="#viaturas">' + UI.icon('carro') + 'Ver stock</a><a class="nx-btn is-glass" href="#leads">' + UI.icon('leads') + 'Acompanhar leads</a></div></div><div class="nx-hero-art">' + UI.carSvg('suv', '#EEF1F6') + '</div></section>' +
      '<div class="nx-grid kpis' + (kpis.length === 4 ? ' n4' : '') + '">' + kpis.join('') + '</div>' +
      '<div class="nx-split"><section class="nx-card"><div class="nx-card-head"><div><h2>Evolução das vendas</h2><p>Últimos 6 meses</p></div>' + (fin() ? '<div class="nx-seg">' + [['fat', 'Faturação'], ['mar', 'Margem'], ['n', 'Unidades']].map(function (x) { return '<button type="button" data-act="metrica" data-id="' + x[0] + '" aria-pressed="' + (metrica === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' : '') + '</div><div id="pn-chart">' + chart() + '</div></section>' +
      '<section class="nx-card"><div class="nx-card-head"><div><h2>Estado do stock</h2><p>Viaturas por situação</p></div><a class="nx-btn is-sm" href="#viaturas">Abrir</a></div>' + donut + '<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)"><h3 style="margin-bottom:6px">Antiguidade</h3>' + aging + '</div></section></div>' +
      '<div class="nx-grid c3"><section class="nx-card"><div class="nx-card-head"><h2>A precisar de atenção</h2>' + UI.badge(alertas.length + '', alertas.length ? 'warn' : 'ok') + '</div><div class="nx-list">' + App.alertsHtml(alertas.slice(0, 5)) + '</div></section>' +
      '<section class="nx-card"><div class="nx-card-head"><h2>Próximos contactos</h2><a class="nx-btn is-sm" href="#leads">Leads</a></div><div class="nx-list">' + (agenda || UI.empty('Sem contactos agendados.')) + '</div></section>' +
      '<section class="nx-card"><div class="nx-card-head"><h2>Equipa de vendas</h2></div><div class="nx-list">' + (equipa || UI.empty('Ainda sem vendas.')) + '</div></section></div>' +
      '<section class="nx-card"><div class="nx-card-head"><h2>Últimas vendas</h2><a class="nx-btn is-sm" href="#vendas">Ver todas</a></div><div class="nx-table-wrap"><table class="nx-table"><thead><tr><th>Viatura</th><th>Cliente</th><th>Data</th><th class="r">Preço</th></tr></thead><tbody>' + ult + '</tbody></table></div></section>',
      actions: { metrica: function (id, el) { metrica = id; Array.prototype.forEach.call(el.parentNode.children, function (b) { b.setAttribute('aria-pressed', b === el); }); document.getElementById('pn-chart').innerHTML = chart(); } } };
  } };

  /* ================= Viaturas ================= */
  var vf = { q: '', estado: 'stock', comb: '', vista: 'grelha' };
  function viaturaFields(v) {
    return [
      { name: 'marca', label: 'Marca', required: true, half: true }, { name: 'modelo', label: 'Modelo', required: true, half: true },
      { name: 'versao', label: 'Versão', half: true }, { name: 'matricula', label: 'Matrícula', required: true, half: true, placeholder: 'AA-00-AA' },
      { name: 'ano', label: 'Ano', type: 'number', required: true, half: true, min: 1980 }, { name: 'km', label: 'Quilómetros', type: 'number', required: true, half: true, min: 0 },
      { name: 'tipo', label: 'Carroçaria', type: 'select', options: L.TIPOS, half: true }, { name: 'cor', label: 'Cor', type: 'select', options: CORES, half: true },
      { name: 'combustivel', label: 'Combustível', type: 'select', options: COMB, half: true }, { name: 'caixa', label: 'Caixa', type: 'select', options: ['Manual', 'Automática'], half: true },
      { name: 'cv', label: 'Potência (cv)', type: 'number', half: true, min: 0 }, { name: 'origem', label: 'Origem', type: 'select', options: ['Retoma', 'Particular', 'Leilão', 'Importação', 'Ex-renting'], half: true },
      { name: 'precoCompra', label: 'Preço de compra (€)', type: 'number', required: true, half: true, min: 0 }, { name: 'precoVenda', label: 'Preço de venda (€)', type: 'number', required: true, half: true, min: 0 },
      { name: 'regimeIva', label: 'Regime de IVA', type: 'select', options: [['margem', 'Regime da margem (2.ª mão)'], ['geral', 'Regime geral (IVA dedutível)']], half: true },
      { name: 'dataEntrada', label: 'Data de entrada', type: 'date', required: true, half: true },
      { name: 'estado', label: 'Estado', type: 'select', options: Object.keys(L.ESTADOS).filter(function (k) { return k !== 'vendido' || (v && v.estado === 'vendido'); }).map(function (k) { return [k, L.ESTADOS[k][0]]; }), half: true },
      { name: 'inspecaoAte', label: 'Inspeção válida até', type: 'date', half: true },
      { name: 'notas', label: 'Notas internas', type: 'textarea' }
    ];
  }
  function editViatura(v) {
    UI.formModal({ title: v ? 'Editar viatura' : 'Nova viatura', fields: viaturaFields(v), values: v || { dataEntrada: U.today(), estado: 'preparacao', regimeIva: 'margem', tipo: 'hatch', ano: +U.today().slice(0, 4) - 5 }, onSubmit: function (val) {
      val.matricula = val.matricula.toUpperCase();
      if (v) { S.update('viaturas', v.id, val); UI.toast('Viatura atualizada'); App.refresh(); }
      else { val.despesas = []; val.equip = []; val.dataVenda = null; var n = S.insert('viaturas', val); UI.toast('Viatura adicionada ao stock'); App.go('viatura-' + n.id); }
    } });
  }
  R.viaturas = { render: function () {
    var hoje = U.today();
    function lista() {
      var q = vf.q.toLowerCase(), list = S.list('viaturas').filter(function (v) {
        if (vf.estado === 'stock' ? !L.emStock(v) : vf.estado && v.estado !== vf.estado) return false;
        if (vf.comb && v.combustivel !== vf.comb) return false;
        return !q || (v.marca + ' ' + v.modelo + ' ' + v.versao + ' ' + v.matricula).toLowerCase().indexOf(q) >= 0;
      }).sort(function (a, b) { return a.dataEntrada < b.dataEntrada ? 1 : -1; });
      if (!list.length) return '<section class="nx-card">' + UI.empty('Nenhuma viatura corresponde aos filtros.') + '</section>';
      if (vf.vista === 'grelha') return '<div class="nx-vgrid">' + list.map(function (v) { var r = L.resultado(v), dias = L.diasStock(v, hoje), velho = L.emStock(v) && dias > 90;
        return '<article class="nx-vcard" data-href="viatura-' + v.id + '">' + UI.carStage(v, '', '<span class="nx-stage-tl">' + estadoBadge(v) + '</span><span class="nx-stage-tr nx-badge plain ' + (velho ? 'crit' : '') + '" data-tip="Dias em stock">' + dias + ' dias</span>') +
          '<div class="nx-vcard-body"><div><h3>' + esc(L.nomeViatura(v)) + '</h3><span class="nx-muted nx-small">' + esc(v.versao) + ' · ' + esc(v.matricula) + '</span></div>' +
          '<div class="nx-tags">' + UI.tag('calendario', v.ano) + UI.tag('velocimetro', U.num(v.km) + ' km') + UI.tag('combustivel', v.combustivel) + UI.tag('caixa', v.caixa) + '</div>' +
          '<div class="nx-vcard-foot"><div><span class="nx-muted nx-small">Preço</span><div class="nx-vcard-price">' + U.eur(v.precoVenda) + '</div></div>' + (fin() ? '<div style="text-align:right"><span class="nx-muted nx-small">Margem líquida</span><div><b class="nx-num ' + (r.liquida >= 0 ? 'nx-pos' : 'nx-neg') + '">' + U.eur(r.liquida) + '</b> <span class="nx-muted nx-small nx-num">' + U.pct(r.pct) + '</span></div></div>' : '') + '</div></div></article>'; }).join('') + '</div>';
      return '<section class="nx-card"><div class="nx-table-wrap flush"><table class="nx-table"><thead><tr><th>Viatura</th><th>Ano / km</th><th>Motorização</th><th>Estado</th><th class="r">Dias</th><th class="r">Preço</th>' + (fin() ? '<th class="r">Custo total</th><th class="r">Margem líq. est.</th>' : '') + '</tr></thead><tbody>' + list.map(function (v) { var r = L.resultado(v), dias = L.diasStock(v, hoje);
        return '<tr data-href="viatura-' + v.id + '"><td>' + vehCell(v) + '</td><td class="nx-num">' + v.ano + '<br><span class="nx-muted nx-small">' + U.num(v.km) + ' km</span></td><td>' + esc(v.combustivel) + '<br><span class="nx-muted nx-small">' + esc(v.caixa) + '</span></td><td>' + estadoBadge(v) + '</td><td class="r nx-num' + (L.emStock(v) && dias > 90 ? ' nx-late' : '') + '">' + dias + '</td><td class="r"><b>' + money(v.precoVenda) + '</b></td>' +
          (fin() ? '<td class="r">' + money(r.custo) + '</td><td class="r">' + money(r.liquida, true) + '<br><span class="nx-muted nx-small nx-num">' + U.pct(r.pct) + '</span></td>' : '') + '</tr>'; }).join('') + '</tbody></table></div></section>';
    }
    var n = S.list('viaturas').filter(L.emStock).length;
    return { title: 'Viaturas', sub: n + ' viaturas em stock', html:
      '<div class="nx-spread"><div class="nx-toolbar" style="flex:1"><input class="nx-input" id="vf-q" type="search" placeholder="Procurar marca, modelo ou matrícula" value="' + esc(vf.q) + '" aria-label="Procurar">' +
      '<select class="nx-select" id="vf-estado" aria-label="Estado"><option value="stock">Em stock</option><option value="">Todas</option>' + Object.keys(L.ESTADOS).map(function (k) { return '<option value="' + k + '">' + L.ESTADOS[k][0] + '</option>'; }).join('') + '</select>' +
      '<select class="nx-select" id="vf-comb" aria-label="Combustível"><option value="">Combustível</option>' + COMB.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select>' +
      '<div class="nx-seg" role="group" aria-label="Vista"><button type="button" data-act="vista" data-id="grelha" aria-pressed="' + (vf.vista === 'grelha') + '" aria-label="Vista em montra">' + UI.icon('grelha') + '</button><button type="button" data-act="vista" data-id="lista" aria-pressed="' + (vf.vista === 'lista') + '" aria-label="Vista em lista">' + UI.icon('lista') + '</button></div></div>' +
      (fin() ? '<button class="nx-btn is-primary" data-act="nova">' + UI.icon('mais') + 'Nova viatura</button>' : '') + '</div><div id="vf-rows">' + lista() + '</div>',
      actions: { nova: function () { editViatura(null); }, vista: function (id) { vf.vista = id; App.refresh(); } },
      mount: function (el) {
        el.querySelector('#vf-estado').value = vf.estado; el.querySelector('#vf-comb').value = vf.comb;
        function upd() { vf.q = el.querySelector('#vf-q').value; vf.estado = el.querySelector('#vf-estado').value; vf.comb = el.querySelector('#vf-comb').value; el.querySelector('#vf-rows').innerHTML = lista(); }
        el.querySelector('.nx-toolbar').addEventListener('input', upd);
      } };
  } };

  function registarVenda(v) {
    var lead = S.list('leads').filter(function (l) { return l.viaturaId === v.id && (l.fase === 'proposta' || l.fase === 'testdrive'); })[0];
    var fields = [
      { name: 'nome', label: 'Nome do cliente', required: true }, { name: 'telefone', label: 'Telefone', half: true }, { name: 'email', label: 'E-mail', type: 'email', half: true },
      { name: 'precoFinal', label: 'Preço final (€)', type: 'number', required: true, half: true, min: 0 }, { name: 'data', label: 'Data da venda', type: 'date', required: true, half: true },
      { name: 'pagamento', label: 'Pagamento', type: 'select', options: ['Pronto pagamento', 'Financiamento', 'Financiamento com retoma'], half: true },
      { name: 'garantiaMeses', label: 'Garantia', type: 'select', options: [[18, '18 meses (acordo com o comprador)'], [36, '36 meses (prazo legal)']], half: true },
      { name: 'consentimento', label: 'Cliente autoriza contactos de marketing', type: 'checkbox' }
    ];
    UI.formModal({ title: 'Registar venda — ' + L.nomeViatura(v), intro: lead ? 'Dados preenchidos a partir do lead em fase de ' + (lead.fase === 'proposta' ? 'proposta' : 'test-drive') + '.' : '', fields: fields, submitLabel: 'Concluir venda',
      values: { nome: lead ? lead.nome : '', telefone: lead ? lead.telefone : '', email: lead ? lead.email : '', precoFinal: v.precoVenda, data: U.today(), garantiaMeses: S.settings().garantiaMeses || 18 },
      onSubmit: function (val) {
        var cli = (val.email && S.list('clientes').find(function (c) { return c.email === val.email; })) || S.insert('clientes', { nome: val.nome, telefone: val.telefone, email: val.email, localidade: '', consentimento: val.consentimento });
        var s = S.insert('vendas', { id: 's' + Date.now().toString(36), viaturaId: v.id, clienteId: cli.id, vendedorId: A.user().id, data: val.data, precoFinal: val.precoFinal, pagamento: val.pagamento, garantiaMeses: +val.garantiaMeses });
        S.update('viaturas', v.id, { estado: 'vendido', dataVenda: val.data });
        if (lead) S.update('leads', lead.id, { fase: 'ganho', proximaAcao: '', proximaData: '' });
        UI.toast('Venda registada'); App.go('venda-' + s.id);
      } });
  }

  R.viatura = { fallback: 'viaturas', render: function (id) {
    var v = S.get('viaturas', id); if (!v) return null;
    var hoje = U.today(), dias = L.diasStock(v, hoje), venda = S.list('vendas').find(function (s) { return s.viaturaId === id; });
    var leads = S.list('leads').filter(function (l) { return l.viaturaId === id; }), preco0 = venda ? venda.precoFinal : v.precoVenda;
    function spec(icon, dt, dd) { return '<div>' + UI.icon(icon) + '<span><dt>' + dt + '</dt><dd class="nx-num">' + esc(dd) + '</dd></span></div>'; }
    function finBox(preco) { var x = L.resultado(v, preco), d = L.despesas(v), m = Math.max(0, x.liquida);
      return '<div class="nx-stack" style="margin-bottom:10px"><span style="flex-grow:' + v.precoCompra + ';background:color-mix(in srgb, var(--muted) 55%, var(--surface))" data-tip="Compra: ' + U.eur(v.precoCompra) + '"></span><span style="flex-grow:' + d + ';background:var(--warn)" data-tip="Despesas: ' + U.eur(d) + '"></span><span style="flex-grow:' + Math.max(0, x.iva) + ';background:var(--violet)" data-tip="IVA estimado: ' + U.eur(x.iva) + '"></span><span style="flex-grow:' + m + ';background:var(--ok)" data-tip="Margem líquida: ' + U.eur(x.liquida) + '"></span></div>' +
        '<div class="nx-legend" style="margin-bottom:14px"><span><i style="background:color-mix(in srgb, var(--muted) 55%, var(--surface))"></i>Compra</span><span><i style="background:var(--warn)"></i>Despesas</span><span><i style="background:var(--violet)"></i>IVA</span><span><i style="background:var(--ok)"></i>Margem</span></div>' +
        '<div class="nx-fin"><div><span>Preço de venda</span>' + money(x.preco) + '</div><div><span>Preço de compra</span>' + money(-v.precoCompra) + '</div><div><span>Despesas de preparação</span>' + money(-d) + '</div><div><span>Margem bruta</span>' + money(x.bruta, true) + '</div><div><span>IVA estimado a entregar</span>' + money(-x.iva) + '</div><div class="total"><span>Margem líquida <span class="nx-muted nx-small">(' + U.pct(x.pct) + ')</span></span>' + money(x.liquida, true) + '</div></div>'; }
    var finHtml = '';
    if (fin()) {
      var desp = (v.despesas || []).map(function (d) { return '<tr><td>' + UI.badge(d.tipo, 'plain') + '</td><td>' + esc(d.descricao) + '</td><td class="nx-num nx-muted">' + U.fmtDate(d.data) + '</td><td class="r">' + money(d.valor) + '</td><td class="r"><button class="nx-btn is-ghost is-sm" data-act="rmDesp" data-id="' + d.id + '" aria-label="Remover despesa">' + UI.icon('lixo') + '</button></td></tr>'; }).join('');
      var lo = Math.floor(v.precoCompra * 0.9 / 50) * 50, hi = Math.ceil(v.precoVenda * 1.06 / 50) * 50;
      finHtml = '<div class="nx-grid c2"><section class="nx-card"><div class="nx-card-head"><div><h2>Rentabilidade</h2><p>Quanto sobra depois de custos e IVA</p></div>' + UI.badge(v.regimeIva === 'geral' ? 'Regime geral' : 'Regime da margem', 'info') + '</div>' +
        (L.emStock(v) ? '<div class="nx-field" style="margin-bottom:16px"><div class="nx-spread"><label for="sim-preco">Simular preço negociado</label><span class="hint">Mínimo sem prejuízo: <b class="nx-num">' + U.eur(L.precoMinimo(v, 0)) + '</b></span></div><div class="nx-row" style="flex-wrap:nowrap"><input class="nx-range" id="sim-range" type="range" min="' + lo + '" max="' + hi + '" step="50" value="' + v.precoVenda + '" aria-label="Preço negociado"><input class="nx-input nx-num" id="sim-preco" type="number" step="50" value="' + v.precoVenda + '" style="width:120px;font-weight:700"></div></div>' : '') +
        '<div id="fin-box"></div><p class="nx-note" style="margin-top:14px">Estimativa de gestão com IVA a 23 %. Não substitui o apuramento do contabilista certificado.</p></section>' +
        '<section class="nx-card"><div class="nx-card-head"><div><h2>Custos de preparação</h2><p>Tudo o que foi gasto para pôr a viatura à venda</p></div><button class="nx-btn is-sm" data-act="addDesp">' + UI.icon('mais') + 'Despesa</button></div><div class="nx-table-wrap"><table class="nx-table"><thead><tr><th>Tipo</th><th>Descrição</th><th>Data</th><th class="r">Valor</th><th></th></tr></thead><tbody>' + (desp || '<tr><td colspan="5">' + UI.empty('Sem despesas registadas.') + '</td></tr>') + '</tbody><tfoot><tr><td colspan="3">Total de despesas</td><td class="r">' + money(L.despesas(v)) + '</td><td></td></tr></tfoot></table></div></section></div>';
    }
    var tl = [['Entrada em stock', U.fmtDate(v.dataEntrada) + ' · ' + v.origem]].concat((v.despesas || []).slice().sort(function (a, b) { return a.data < b.data ? -1 : 1; }).map(function (d) { return [d.descricao, U.fmtDate(d.data) + ' · ' + d.tipo + (fin() ? ' · ' + U.eur(d.valor) : '')]; }));
    if (v.estado === 'reservado') tl.push(['Reservada', 'A aguardar conclusão da venda']);
    if (venda) tl.push(['Vendida', U.fmtDate(venda.data) + ' · ' + venda.pagamento]);
    return { title: L.nomeViatura(v), sub: v.versao + ' · ' + v.matricula, html:
      '<div class="nx-spread"><a class="nx-btn is-ghost" href="#viaturas">' + UI.icon('voltar') + 'Viaturas</a><div class="nx-row">' +
      (fin() ? '<button class="nx-btn" data-act="editar">' + UI.icon('editar') + 'Editar</button>' : '') +
      (venda ? '<a class="nx-btn is-primary" href="#venda-' + venda.id + '">' + UI.icon('vendas') + 'Ver venda</a>' : '<button class="nx-btn is-primary" data-act="vender">' + UI.icon('vendas') + 'Registar venda</button>') + '</div></div>' +
      '<div class="nx-grid c2">' + UI.carStage(v, 'hero', '<span class="nx-stage-tl">' + estadoBadge(v) + '</span><span class="nx-stage-tr nx-badge plain' + (L.emStock(v) && dias > 90 ? ' crit' : '') + '">' + dias + ' dias em stock</span>' + (fin() ? '<span class="nx-stage-br nx-noprint"><label class="nx-btn is-sm" for="foto-input">' + UI.icon('mais') + (v.foto ? 'Trocar fotografia' : 'Fotografia') + '</label>' + (v.foto ? '<button class="nx-btn is-sm" data-act="rmFoto" aria-label="Remover fotografia">' + UI.icon('lixo') + '</button>' : '') + '<input type="file" id="foto-input" accept="image/*" hidden></span>' : '')) +
      '<section class="nx-card" style="display:flex;flex-direction:column;gap:16px"><div class="nx-spread" style="align-items:flex-start"><div><h2 style="font-size:22px">' + esc(L.nomeViatura(v)) + '</h2><span class="nx-muted">' + esc(v.versao) + '</span></div><div style="text-align:right"><span class="nx-muted nx-small">Preço de venda</span><div class="nx-kpi-value">' + U.eur(v.precoVenda) + '</div></div></div>' +
      '<dl class="nx-dl">' + spec('etiqueta', 'Matrícula', v.matricula) + spec('calendario', 'Registo', (v.mes ? String(v.mes).padStart(2, '0') + '/' : '') + v.ano) + spec('velocimetro', 'Quilómetros', U.num(v.km) + ' km') + spec('combustivel', 'Combustível', v.combustivel) + spec('caixa', 'Caixa', v.caixa) + spec('raio', 'Potência', v.cv ? v.cv + ' cv' : '—') + spec('gota', 'Cor', v.cor) + spec('escudo', 'Inspeção até', U.fmtDate(v.inspecaoAte)) + '</dl>' +
      (v.equip && v.equip.length ? '<div><h3 style="margin-bottom:8px">Equipamento</h3><div class="nx-tags">' + v.equip.map(function (e) { return UI.tag('certo', e); }).join('') + '</div></div>' : '') +
      (v.notas ? '<p class="nx-note">' + esc(v.notas) + '</p>' : '') + '</section></div>' + finHtml +
      '<div class="nx-grid c3"><section class="nx-card"><div class="nx-card-head"><div><h2>Simulador de financiamento</h2><p>Para responder ao cliente na hora</p></div>' + UI.icon('calculadora') + '</div><div class="nx-form"><div class="nx-field half"><label for="fi-entrada">Entrada (€)</label><input class="nx-input nx-num" id="fi-entrada" type="number" step="100" min="0" value="' + Math.round(preco0 * 0.2 / 100) * 100 + '"></div><div class="nx-field half"><label for="fi-prazo">Prazo</label><select class="nx-select" id="fi-prazo">' + [24, 36, 48, 60, 72, 84, 96, 120].map(function (m) { return '<option value="' + m + '"' + (m === 84 ? ' selected' : '') + '>' + m + ' meses</option>'; }).join('') + '</select></div><div class="nx-field"><label for="fi-tan">TAN (%)</label><input class="nx-input nx-num" id="fi-tan" type="number" step="0.1" min="0" value="8.9"></div></div><div id="fi-out" style="margin-top:14px"></div><p class="nx-note" style="margin-top:12px">Simulação indicativa, sem comissões nem seguros. Não constitui proposta de crédito.</p></section>' +
      '<section class="nx-card"><div class="nx-card-head"><h2>Histórico</h2></div><div class="nx-timeline">' + tl.map(function (t) { return '<div><span><b>' + esc(t[0]) + '</b><span class="nx-muted nx-small">' + esc(t[1]) + '</span></span></div>'; }).join('') + '</div></section>' +
      '<section class="nx-card"><div class="nx-card-head"><h2>Interessados</h2><a class="nx-btn is-sm" href="#leads">Ver leads</a></div>' + (leads.length ? '<div class="nx-list">' + leads.map(function (l) { var f = L.FASES.find(function (x) { return x[0] === l.fase; }); return '<div class="nx-spread" style="flex-wrap:nowrap">' + person(l.nome, l.origem + ' · ' + l.telefone) + UI.badge(f[1], l.fase === 'ganho' ? 'ok' : l.fase === 'perdido' ? 'crit' : 'info') + '</div>'; }).join('') + '</div>' : UI.empty('Ainda sem interessados registados.')) + '</section></div>',
      actions: {
        editar: function () { editViatura(v); },
        rmFoto: function () { S.update('viaturas', v.id, { foto: null }); App.refresh(); },
        vender: function () { registarVenda(v); },
        addDesp: function () { UI.formModal({ title: 'Nova despesa', fields: [{ name: 'tipo', label: 'Tipo', type: 'select', options: ['Preparação', 'Mecânica', 'Chapa e pintura', 'Legalização', 'Transporte', 'Outro'], half: true }, { name: 'valor', label: 'Valor (€)', type: 'number', required: true, half: true, min: 0, step: '0.01' }, { name: 'descricao', label: 'Descrição', required: true }, { name: 'data', label: 'Data', type: 'date', required: true, half: true }], values: { data: U.today() }, onSubmit: function (d) { d.id = 'd' + Date.now().toString(36); S.update('viaturas', v.id, { despesas: (v.despesas || []).concat([d]) }); UI.toast('Despesa registada'); App.refresh(); } }); },
        rmDesp: function (did) { S.update('viaturas', v.id, { despesas: v.despesas.filter(function (d) { return d.id !== did; }) }); UI.toast('Despesa removida'); App.refresh(); }
      },
      mount: function (el) {
        var ft = el.querySelector('#foto-input'); if (ft) ft.addEventListener('change', function () { if (ft.files[0]) UI.readPhoto(ft.files[0], function (url) { S.update('viaturas', v.id, { foto: url }); UI.toast('Fotografia atualizada'); App.refresh(); }); });
        var box = el.querySelector('#fin-box'), sim = el.querySelector('#sim-preco'), rg = el.querySelector('#sim-range');
        if (box) box.innerHTML = finBox(preco0);
        if (sim) { sim.addEventListener('input', function () { rg.value = sim.value; box.innerHTML = finBox(+sim.value || 0); }); rg.addEventListener('input', function () { sim.value = rg.value; box.innerHTML = finBox(+rg.value); }); }
        function fi() { var ent = +el.querySelector('#fi-entrada').value || 0, n = +el.querySelector('#fi-prazo').value, cap = Math.max(0, preco0 - ent), p = L.prestacao(cap, +el.querySelector('#fi-tan').value || 0, n);
          el.querySelector('#fi-out').innerHTML = '<div class="nx-spread" style="background:var(--brand-soft);border-radius:12px;padding:12px 14px"><span>Prestação mensal</span><b class="nx-num" style="font:700 22px var(--font-display);color:var(--brand-ink)">' + p.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' }) + '</b></div><div class="nx-fin nx-small" style="margin-top:10px"><div><span class="nx-muted">Montante financiado</span>' + money(cap) + '</div><div><span class="nx-muted">Total das prestações</span>' + money(p * n) + '</div></div>'; }
        el.querySelector('.nx-form').addEventListener('input', fi); fi();
      } };
  } };

  /* ================= Leads ================= */
  function editLead(l) {
    var stock = S.list('viaturas').filter(function (v) { return L.emStock(v) || (l && v.id === l.viaturaId); });
    UI.formModal({ title: l ? 'Editar lead' : 'Novo lead', fields: [
      { name: 'nome', label: 'Nome', required: true }, { name: 'telefone', label: 'Telefone', half: true }, { name: 'email', label: 'E-mail', type: 'email', half: true },
      { name: 'viaturaId', label: 'Viatura de interesse', type: 'select', options: stock.map(function (v) { return [v.id, L.nomeViatura(v) + ' · ' + v.matricula]; }) },
      { name: 'origem', label: 'Origem', type: 'select', options: ['Portal de anúncios', 'Website', 'Instagram', 'Visita ao stand', 'Recomendação', 'Telefone'], half: true },
      { name: 'fase', label: 'Fase', type: 'select', options: L.FASES, half: true },
      { name: 'vendedorId', label: 'Responsável', type: 'select', options: A.tenant().users.map(function (u) { return [u.id, u.nome]; }), half: true },
      { name: 'proximaData', label: 'Próximo contacto', type: 'date', half: true }, { name: 'proximaAcao', label: 'Próxima ação' }, { name: 'notas', label: 'Notas', type: 'textarea' }
    ], values: l || { fase: 'novo', vendedorId: A.user().id, proximaData: U.addDays(U.today(), 1), proximaAcao: 'Ligar para agendar visita' }, onSubmit: function (val) {
      if (l) S.update('leads', l.id, val); else S.insert('leads', val);
      UI.toast(l ? 'Lead atualizado' : 'Lead criado'); App.refresh();
    } });
  }
  var COR_FASE = { novo: 'var(--info)', contactado: 'var(--violet)', testdrive: 'var(--warn)', proposta: 'var(--brand)', ganho: 'var(--ok)', perdido: 'var(--crit)' };
  R.leads = { render: function () {
    var hoje = U.today(), leads = S.list('leads'), vm = byId(S.list('viaturas')), ativos = leads.filter(function (l) { return L.FASES_ATIVAS.indexOf(l.fase) >= 0; });
    var cols = L.FASES.map(function (f) {
      var items = leads.filter(function (l) { return l.fase === f[0]; }), valor = U.sum(items, function (l) { return vm[l.viaturaId] ? vm[l.viaturaId].precoVenda : 0; });
      return '<div class="nx-col" data-fase="' + f[0] + '"><div class="nx-col-head"><b><i style="--c:' + COR_FASE[f[0]] + '"></i>' + f[1] + ' <span class="nx-muted">' + items.length + '</span></b><span class="nx-small nx-muted nx-num">' + (items.length ? kEur(valor) : '') + '</span></div>' + items.map(function (l) { var v = vm[l.viaturaId], late = l.proximaData && l.proximaData < hoje && L.FASES_ATIVAS.indexOf(l.fase) >= 0;
        return '<article class="nx-lead" draggable="true" data-lead="' + l.id + '"><div class="nx-spread" style="flex-wrap:nowrap">' + person(l.nome, l.origem) + '<button class="nx-btn is-ghost is-sm" data-act="editar" data-id="' + l.id + '" aria-label="Editar lead">' + UI.icon('editar') + '</button></div>' +
          (v ? '<div class="nx-lead-car">' + UI.carStage(v, 'thumb') + '<span><b>' + esc(L.nomeViatura(v)) + '</b><br><span class="nx-muted nx-num">' + U.eur(v.precoVenda) + '</span></span></div>' : '<span class="nx-small nx-muted">Viatura removida</span>') +
          (l.proximaAcao ? '<div class="nx-next' + (late ? ' nx-late' : '') + '">' + UI.icon('relogio') + '<span>' + esc(l.proximaAcao) + ' · ' + quando(l.proximaData, hoje) + (late ? ' (em atraso)' : '') + '</span></div>' : '') +
          '<div class="nx-spread" style="flex-wrap:nowrap">' + UI.avatar(userName(l.vendedorId), 'sm') + '<select class="nx-select" data-move="' + l.id + '" aria-label="Mover para fase">' + L.FASES.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === l.fase ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div></article>'; }).join('') + '</div>';
    }).join('');
    function move(id, fase) { S.update('leads', id, { fase: fase }); App.refresh(); }
    return { title: 'Leads', sub: ativos.length + ' oportunidades em curso', html:
      '<div class="nx-spread"><p class="nx-muted">Arraste um cartão para mudar de fase, ou use o seletor em cada cartão.</p><button class="nx-btn is-primary" data-act="novo">' + UI.icon('mais') + 'Novo lead</button></div><div class="nx-kanban">' + cols + '</div>',
      actions: { novo: function () { editLead(null); }, editar: function (id) { editLead(S.get('leads', id)); } },
      mount: function (el) {
        el.addEventListener('change', function (e) { if (e.target.dataset.move) move(e.target.dataset.move, e.target.value); });
        el.addEventListener('dragstart', function (e) { var c = e.target.closest('[data-lead]'); if (c) e.dataTransfer.setData('text/plain', c.dataset.lead); });
        el.addEventListener('dragover', function (e) { var c = e.target.closest('.nx-col'); if (c) { e.preventDefault(); c.classList.add('is-over'); } });
        el.addEventListener('dragleave', function (e) { var c = e.target.closest('.nx-col'); if (c && !c.contains(e.relatedTarget)) c.classList.remove('is-over'); });
        el.addEventListener('drop', function (e) { var c = e.target.closest('.nx-col'); if (c) { e.preventDefault(); move(e.dataTransfer.getData('text/plain'), c.dataset.fase); } });
      } };
  } };

  /* ================= Vendas ================= */
  R.vendas = { render: function () {
    var vendas = S.list('vendas').sort(function (a, b) { return a.data < b.data ? 1 : -1; }), vm = byId(S.list('viaturas')), cm = byId(S.list('clientes')), tot = 0, totM = 0;
    var rows = vendas.map(function (s) { var v = vm[s.viaturaId], c = cm[s.clienteId], m = v ? L.resultado(v, s.precoFinal).liquida : 0; tot += s.precoFinal; totM += m;
      return '<tr data-href="venda-' + s.id + '"><td>' + (v ? vehCell(v) : '—') + '</td><td>' + person(c ? c.nome : '—', userName(s.vendedorId) !== '—' ? 'Vendido por ' + userName(s.vendedorId) : '') + '</td><td class="nx-num">' + U.fmtDate(s.data) + '</td><td>' + UI.badge(s.pagamento, 'plain') + '</td><td class="nx-num nx-muted">' + U.fmtDate(L.garantiaAte(s)) + '</td><td class="r"><b>' + money(s.precoFinal) + '</b></td>' + (fin() ? '<td class="r">' + money(m, true) + '</td>' : '') + '</tr>'; }).join('');
    var n = vendas.length || 1, kp = [UI.kpi({ icon: 'vendas', tone: 'ok', label: 'Vendas registadas', value: vendas.length, count: vendas.length, sub: 'Últimos 6 meses' })];
    if (fin()) kp.push(UI.kpi({ icon: 'euro', label: 'Faturação', value: U.eur(tot), count: tot, fmt: 'eur', sub: 'IVA incluído' }));
    kp.push(UI.kpi({ icon: 'etiqueta', tone: 'info', label: 'Preço médio', value: U.eur(tot / n), count: tot / n, fmt: 'eur', sub: 'Por viatura vendida' }));
    if (fin()) kp.push(UI.kpi({ icon: 'tendencia', tone: 'violet', label: 'Margem líquida média', value: U.eur(totM / n), count: totM / n, fmt: 'eur', sub: tot ? U.pct(totM / tot) + ' da faturação' : '' }));
    return { title: 'Vendas', sub: 'Para registar uma venda, abra a viatura', html: '<div class="nx-grid kpis n4">' + kp.join('') + '</div><section class="nx-card"><div class="nx-table-wrap flush"><table class="nx-table"><thead><tr><th>Viatura</th><th>Cliente</th><th>Data</th><th>Pagamento</th><th>Garantia até</th><th class="r">Preço final</th>' + (fin() ? '<th class="r">Margem líq.</th>' : '') + '</tr></thead><tbody>' + (rows || '<tr><td colspan="7">' + UI.empty('Ainda sem vendas.') + '</td></tr>') + '</tbody><tfoot><tr><td colspan="5">Total</td><td class="r">' + money(tot) + '</td>' + (fin() ? '<td class="r">' + money(totM, true) + '</td>' : '') + '</tr></tfoot></table></div></section>' };
  } };

  R.venda = { fallback: 'vendas', render: function (id) {
    var s = S.get('vendas', id); if (!s) return null;
    var v = S.get('viaturas', s.viaturaId) || {}, c = S.get('clientes', s.clienteId) || {}, e = S.settings();
    return { title: 'Resumo de venda', sub: 'Documento interno', html:
      '<div class="nx-spread nx-noprint"><a class="nx-btn is-ghost" href="#vendas">' + UI.icon('voltar') + 'Vendas</a>' + (App.embedded ? '<span class="nx-muted nx-small">Impressão e PDF disponíveis na versão instalada.</span>' : '<button class="nx-btn is-primary" data-act="imprimir">' + UI.icon('imprimir') + 'Imprimir ou guardar PDF</button>') + '</div>' +
      '<article class="nx-doc"><div class="nx-doc-head"><div class="nx-row">' + App.logoHtml(e) + '<div><b style="font-size:16px">' + esc(e.nome) + '</b><div class="nx-muted nx-small">' + esc(e.morada || '') + '<br>NIF ' + esc(e.nif || '') + ' · ' + esc(e.telefone || '') + ' · ' + esc(e.email || '') + '</div></div></div><div style="text-align:right"><h2>Resumo de venda</h2><div class="nx-muted nx-small nx-num">N.º ' + esc(s.id.toUpperCase()) + ' · ' + U.fmtDate(s.data) + '</div></div></div>' +
      '<div class="nx-grid c2"><div><h3>Comprador</h3><p>' + esc(c.nome || '—') + '<br><span class="nx-muted">' + esc(c.telefone || '') + (c.email ? ' · ' + esc(c.email) : '') + '</span></p></div><div><h3>Vendedor</h3><p>' + esc(userName(s.vendedorId)) + '</p></div></div>' +
      '<div><h3>Viatura</h3><table><tbody><tr><td>Marca e modelo</td><td class="r"><b>' + esc((v.marca || '') + ' ' + (v.modelo || '') + ' ' + (v.versao || '')) + '</b></td></tr><tr><td>Matrícula</td><td class="r nx-num">' + esc(v.matricula || '—') + '</td></tr><tr><td>Ano · quilómetros</td><td class="r nx-num">' + (v.ano || '—') + ' · ' + U.num(v.km) + ' km</td></tr><tr><td>Combustível · caixa</td><td class="r">' + esc(v.combustivel || '') + ' · ' + esc(v.caixa || '') + '</td></tr></tbody></table></div>' +
      '<div><h3>Condições</h3><table><tbody><tr><td>Forma de pagamento</td><td class="r">' + esc(s.pagamento) + '</td></tr><tr><td>Garantia</td><td class="r">' + s.garantiaMeses + ' meses, até ' + U.fmtDate(L.garantiaAte(s)) + '</td></tr></tbody></table></div><div class="nx-doc-total"><span>Preço final (IVA incluído)</span><span class="nx-num">' + U.eur(s.precoFinal) + '</span></div>' +
      '<div class="nx-sign"><div>O vendedor</div><div>O comprador</div></div>' +
      '<p class="nx-muted nx-small">Documento interno sem valor fiscal. A fatura é emitida em programa de faturação certificado pela Autoridade Tributária.</p></article>',
      actions: { imprimir: function () { window.print(); } } };
  } };

  /* ================= Clientes ================= */
  function editCliente(c) {
    UI.formModal({ title: c ? 'Editar cliente' : 'Novo cliente', fields: [{ name: 'nome', label: 'Nome', required: true }, { name: 'telefone', label: 'Telefone', half: true }, { name: 'email', label: 'E-mail', type: 'email', half: true }, { name: 'localidade', label: 'Localidade', half: true }, { name: 'consentimento', label: 'Autoriza contactos de marketing (RGPD)', type: 'checkbox' }], values: c, onSubmit: function (val) { if (c) S.update('clientes', c.id, val); else S.insert('clientes', val); UI.toast(c ? 'Cliente atualizado' : 'Cliente criado'); App.refresh(); } });
  }
  R.clientes = { render: function () {
    var vendas = S.list('vendas'), vm = byId(S.list('viaturas')), cl = S.list('clientes');
    var rows = cl.sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt'); }).map(function (c) { var comp = vendas.filter(function (s) { return s.clienteId === c.id; });
      return '<tr><td>' + person(c.nome, c.localidade) + '</td><td class="nx-num">' + esc(c.telefone || '—') + '<br><span class="nx-muted nx-small">' + esc(c.email || '') + '</span></td><td>' + (comp.map(function (s) { return '<a class="nx-tag" style="text-decoration:none" href="#venda-' + s.id + '">' + UI.icon('carro') + esc(vm[s.viaturaId] ? L.nomeViatura(vm[s.viaturaId]) : 'Venda') + '</a>'; }).join(' ') || '<span class="nx-muted">—</span>') + '</td><td>' + UI.badge(c.consentimento ? 'Autorizado' : 'Sem autorização', c.consentimento ? 'ok' : '') + '</td><td class="r"><button class="nx-btn is-ghost is-sm" data-act="editar" data-id="' + c.id + '" aria-label="Editar cliente">' + UI.icon('editar') + '</button></td></tr>'; }).join('');
    return { title: 'Clientes', sub: cl.length + ' clientes', html: '<div class="nx-spread"><p class="nx-muted">Histórico de compras e autorização de contacto de cada cliente.</p><button class="nx-btn is-primary" data-act="novo">' + UI.icon('mais') + 'Novo cliente</button></div><section class="nx-card"><div class="nx-table-wrap flush"><table class="nx-table"><thead><tr><th>Cliente</th><th>Contacto</th><th>Compras</th><th>Marketing</th><th></th></tr></thead><tbody>' + (rows || '<tr><td colspan="5">' + UI.empty('Ainda sem clientes.') + '</td></tr>') + '</tbody></table></div></section>',
      actions: { novo: function () { editCliente(null); }, editar: function (id) { editCliente(S.get('clientes', id)); } } };
  } };

  /* ================= Definições ================= */
  R.definicoes = { perm: 'definicoes', render: function () {
    var s = S.settings();
    var fields = [{ name: 'nome', label: 'Nome da empresa', required: true }, { name: 'nif', label: 'NIF', half: true }, { name: 'telefone', label: 'Telefone', half: true }, { name: 'email', label: 'E-mail', half: true }, { name: 'garantiaMeses', label: 'Garantia por omissão', type: 'select', options: [[18, '18 meses'], [36, '36 meses']], half: true }, { name: 'morada', label: 'Morada' }];
    return { title: 'Definições', sub: 'Identidade e dados da empresa', html:
      '<div class="nx-grid c2"><section class="nx-card"><div class="nx-card-head"><div><h2>Dados da empresa</h2><p>Aparecem nos documentos e no menu</p></div></div><div id="def-form">' + UI.fieldsHtml(fields, s) + '</div>' +
      '<div class="nx-row" style="margin-top:16px"><button class="nx-btn is-primary" data-act="guardar">Guardar alterações</button></div></section>' +
      '<div class="nx-grid" style="align-content:start"><section class="nx-card"><div class="nx-card-head"><div><h2>Marca</h2><p>Nome, cor e logótipo do cliente</p></div></div><div class="nx-row" style="gap:14px">' + App.logoHtml(s) + '<div style="flex:1;min-width:0"><b style="font:700 16px var(--font-display)">' + esc(s.nome) + '</b><div class="nx-muted nx-small">Cor ' + esc(s.cor) + (s.logo ? ' · com logótipo' : ' · iniciais como logótipo') + '</div></div><button class="nx-btn" data-act="marca">' + UI.icon('paleta') + 'Personalizar</button></div></section>' +
      '<section class="nx-card"><div class="nx-card-head"><div><h2>Dados de demonstração</h2><p>Voltar ao estado inicial</p></div></div><p class="nx-muted">Repõe viaturas, leads, vendas, clientes e identidade desta empresa. As alterações feitas durante a apresentação são apagadas.</p><div class="nx-row" style="margin-top:14px"><button class="nx-btn is-danger" data-act="repor">Repor dados de demonstração</button><a class="nx-btn" href="#demo">' + UI.icon('info') + 'O que é demonstração?</a></div>' +
      '<p class="nx-note" style="margin-top:16px">Os dados ficam apenas neste navegador e renovam-se automaticamente ao fim de 7 dias.</p></section></div></div>',
      actions: {
        marca: function () { App.personalizar(); },
        guardar: function () { var form = document.querySelector('#def-form form'); if (!form.checkValidity()) { form.reportValidity(); return; } var val = UI.readForm(form, fields); val.garantiaMeses = +val.garantiaMeses; S.settings(val); UI.toast('Definições guardadas'); App.refresh(); },
        repor: function () { UI.confirm('Repor dados de demonstração', 'Todas as alterações feitas nesta empresa serão apagadas. Continuar?', 'Repor dados', function () { S.reset(); App.applyBrand(S.settings().cor); UI.toast('Dados repostos'); App.refresh(); }, true); }
      } };
  } };

  /* ================= Sobre a demonstração ================= */
  R.demo = { render: function () {
    var linhas = [
      ['Interface, navegação e design responsivo', 'ok', 'Pronto', 'Reutilizado tal como está.'],
      ['Regras de negócio (margens, IVA estimado, rotação, garantias)', 'ok', 'Pronto', 'Código testado; validar pressupostos fiscais com o contabilista do cliente.'],
      ['Personalização de nome, cor e logótipo', 'ok', 'Pronto', 'Configurável por empresa, sem programação.'],
      ['Viaturas, leads, vendas e clientes', 'warn', 'Demonstração', 'Dados fictícios guardados neste navegador. Em produção: base de dados na nuvem com cópias de segurança.'],
      ['Início de sessão e perfis', 'warn', 'Demonstração', 'Escolha de perfil sem palavra-passe. Em produção: e-mail e palavra-passe, recuperação de acesso e sessões seguras.'],
      ['Isolamento de dados entre empresas', 'warn', 'Demonstração', 'Separação lógica no navegador. Em produção: regras de segurança por empresa aplicadas no servidor.'],
      ['Fotografias das viaturas', 'warn', 'Demonstração', 'Ilustração por carroçaria e cor, com uma fotografia por viatura guardada no navegador. Em produção: galeria completa na nuvem.'],
      ['Resumo de venda imprimível', 'warn', 'Demonstração', 'Documento interno. A faturação é sempre feita em programa certificado pela AT; a ligação a esse programa é um módulo opcional.'],
      ['Publicação em portais de anúncios, financiamento e assinatura digital', '', 'Não incluído', 'Desenvolvido à medida, se o cliente o pedir.']
    ];
    return { title: 'Sobre esta demonstração', html: '<section class="nx-card"><div class="nx-card-head"><h2>O que está pronto e o que é demonstração</h2></div><p class="nx-muted" style="max-width:70ch;margin-bottom:14px">Esta versão serve para mostrar o produto a funcionar. Empresas, pessoas, contactos e matrículas são inventados. A tabela indica o que passa diretamente para a versão do cliente e o que é configurado na instalação.</p><div class="nx-table-wrap"><table class="nx-table"><thead><tr><th>Funcionalidade</th><th>Estado</th><th>Na versão do cliente</th></tr></thead><tbody>' + linhas.map(function (l) { return '<tr><td><b>' + esc(l[0]) + '</b></td><td>' + UI.badge(l[2], l[1]) + '</td><td class="nx-muted">' + esc(l[3]) + '</td></tr>'; }).join('') + '</tbody></table></div></section>' };
  } };
})();
