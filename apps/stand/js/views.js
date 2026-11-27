/* Noveraxis Stand — ecrãs. Cada rota devolve {title, html, actions, mount}. */
(function () {
  'use strict';
  var NX = window.NX, U = NX.util, UI = NX.ui, S = NX.store, L = NX.standLogic, A = NX.auth, App = NX.app, esc = U.esc;
  var R = NX.standRoutes = {};

  function fin() { return A.can('financeiro'); }
  function byId(list) { var m = {}; list.forEach(function (x) { m[x.id] = x; }); return m; }
  function userName(id) { var u = A.tenant().users.find(function (x) { return x.id === id; }); return u ? u.nome : '—'; }
  function estadoBadge(v) { var e = L.ESTADOS[v.estado]; return UI.badge(e[0], e[1]); }
  function vehCell(v) { return '<div class="nx-veh">' + UI.carThumb(v.cor) + '<div><b>' + esc(L.nomeViatura(v)) + '</b><span class="nx-muted nx-small">' + esc(v.versao) + ' · ' + esc(v.matricula) + '</span></div></div>'; }
  function kEur(n) { return (n / 1000).toLocaleString('pt-PT', { maximumFractionDigits: 1 }) + ' k€'; }
  function money(n, signed) { return '<span class="nx-num' + (signed ? (n >= 0 ? ' nx-pos' : ' nx-neg') : '') + '">' + U.eur(n) + '</span>'; }
  var COMB = ['Diesel', 'Gasolina', 'Híbrido', 'Elétrico', 'GPL'], CORES = ['Branco', 'Preto', 'Cinzento', 'Prata', 'Azul', 'Vermelho', 'Verde'];

  /* ================= Painel ================= */
  R.painel = { render: function () {
    var hoje = U.today(), mes = U.monthKey(hoje), mesAnt = U.monthKey(U.addMonths(hoje, -1));
    var viaturas = S.list('viaturas'), vendas = S.list('vendas'), leads = S.list('leads'), vm = byId(viaturas), cm = byId(S.list('clientes'));
    var stock = viaturas.filter(L.emStock), ativos = leads.filter(function (l) { return L.FASES_ATIVAS.indexOf(l.fase) >= 0; });
    var atrasados = ativos.filter(function (l) { return l.proximaData && l.proximaData < hoje; });
    function doMes(k) { return vendas.filter(function (s) { return U.monthKey(s.data) === k; }); }
    function liq(s) { return vm[s.viaturaId] ? L.resultado(vm[s.viaturaId], s.precoFinal).liquida : 0; }
    var vMes = doMes(mes), vAnt = doMes(mesAnt), fat = U.sum(vMes, function (s) { return s.precoFinal; }), margem = U.sum(vMes, liq);
    var d = vMes.length - vAnt.length, delta = d === 0 ? 'igual ao mês anterior' : '<span class="' + (d > 0 ? 'nx-delta-up">▲ +' : 'nx-delta-down">▼ ') + d + '</span> face ao mês anterior';
    var vendidas = viaturas.filter(function (v) { return v.estado === 'vendido'; }), rot = vendidas.length ? Math.round(U.sum(vendidas, function (v) { return L.diasStock(v, hoje); }) / vendidas.length) : 0;

    var kpis = [UI.kpi('Viaturas em stock', stock.length, 'Valor de venda ' + U.eur(U.sum(stock, function (v) { return v.precoVenda; })))];
    if (fin()) kpis.push(UI.kpi('Capital investido', U.eur(U.sum(stock, L.custo)), 'Compra + preparação do stock'));
    kpis.push(UI.kpi('Vendas este mês', vMes.length, (fin() ? U.eur(fat) + ' · ' : '') + delta));
    if (fin()) kpis.push(UI.kpi('Margem líquida do mês', U.eur(margem), fat ? U.pct(margem / fat) + ' da faturação, após IVA' : 'Sem vendas este mês'));
    kpis.push(UI.kpi('Leads ativos', ativos.length, atrasados.length ? '<span class="nx-late">' + atrasados.length + ' com ação em atraso</span>' : 'Todos em dia'));
    kpis.push(UI.kpi('Rotação média', rot + ' dias', 'Tempo em stock das viaturas vendidas'));

    var meses = []; for (var i = 5; i >= 0; i--) meses.push(U.monthKey(U.addMonths(hoje.slice(0, 8) + '01', -i)));
    var serie = meses.map(function (k) { var vs = doMes(k), f = U.sum(vs, function (s) { return s.precoFinal; });
      return fin() ? { label: U.monthLabel(k), value: f, tip: U.monthLabel(k) + '\nFaturação: ' + U.eur(f) + '\nUnidades: ' + vs.length + '\nMargem líquida: ' + U.eur(U.sum(vs, liq)) } : { label: U.monthLabel(k), value: vs.length, tip: U.monthLabel(k) + ': ' + vs.length + ' viaturas vendidas' }; });

    var alertas = [];
    stock.filter(function (v) { return L.diasStock(v, hoje) > 90; }).forEach(function (v) { alertas.push(['crit', 'viatura-' + v.id, L.nomeViatura(v) + ' há ' + L.diasStock(v, hoje) + ' dias em stock', fin() ? U.eur(L.custo(v)) + ' de capital parado. Rever preço ou canal de venda.' : 'Viatura parada. Reforçar divulgação.']); });
    atrasados.forEach(function (l) { alertas.push(['warn', 'leads', 'Contacto em atraso: ' + l.nome, l.proximaAcao + ' — previsto para ' + U.fmtDate(l.proximaData)]); });
    stock.filter(function (v) { return v.estado === 'preparacao' && L.diasStock(v, hoje) > 15; }).forEach(function (v) { alertas.push(['warn', 'viatura-' + v.id, L.nomeViatura(v) + ' em preparação há ' + L.diasStock(v, hoje) + ' dias', 'Ainda não está à venda.']); });
    stock.filter(function (v) { return v.inspecaoAte && U.days(hoje, v.inspecaoAte) <= 30; }).forEach(function (v) { alertas.push(['info', 'viatura-' + v.id, 'Inspeção de ' + L.nomeViatura(v) + ' termina a ' + U.fmtDate(v.inspecaoAte), 'Matrícula ' + v.matricula]); });

    var faixas = [0, 0, 0, 0], faixasVal = [0, 0, 0, 0];
    stock.forEach(function (v) { var f = L.faixaStock(L.diasStock(v, hoje)); faixas[f]++; faixasVal[f] += L.custo(v); });
    var maxF = Math.max.apply(null, faixas.concat([1]));
    var aging = L.FAIXAS.map(function (lab, i) { return '<div class="nx-hbar" data-tip="' + esc(lab + ': ' + faixas[i] + ' viaturas' + (fin() ? '\nCapital: ' + U.eur(faixasVal[i]) : '')) + '"><span class="nx-small">' + lab + '</span><div class="nx-hbar-track"><div class="nx-hbar-fill" style="width:' + (faixas[i] / maxF * 100) + '%;background:color-mix(in srgb, var(--brand) ' + (40 + i * 20) + '%, var(--surface))"></div></div><b class="nx-num">' + faixas[i] + '</b></div>'; }).join('');

    var ult = vendas.slice().sort(function (a, b) { return a.data < b.data ? 1 : -1; }).slice(0, 5).map(function (s) { var v = vm[s.viaturaId], c = cm[s.clienteId];
      return '<tr data-href="venda-' + s.id + '"><td class="nx-num">' + U.fmtDate(s.data) + '</td><td>' + esc(v ? L.nomeViatura(v) : '—') + '</td><td>' + esc(c ? c.nome : '—') + '</td><td class="r">' + money(s.precoFinal) + '</td></tr>'; }).join('');

    return { title: 'Painel', html:
      '<div class="nx-grid kpis">' + kpis.join('') + '</div>' +
      '<div class="nx-split"><section class="nx-card"><div class="nx-card-head"><h2>' + (fin() ? 'Faturação nos últimos 6 meses' : 'Viaturas vendidas nos últimos 6 meses') + '</h2></div>' + UI.barChart(serie, fin() ? kEur : function (n) { return String(Math.round(n * 10) / 10).replace('.', ','); }) + '</section>' +
      '<section class="nx-card"><div class="nx-card-head"><h2>A precisar de atenção</h2>' + UI.badge(alertas.length + '', alertas.length ? 'warn' : 'ok') + '</div><div class="nx-list">' + (alertas.length ? alertas.slice(0, 7).map(function (a) { return '<a class="nx-alert ' + a[0] + '" href="#' + a[1] + '">' + UI.icon(a[0] === 'info' ? 'relogio' : 'alerta') + '<span><b>' + esc(a[2]) + '</b><span class="nx-muted nx-small">' + esc(a[3]) + '</span></span></a>'; }).join('') : UI.empty('Sem alertas. Tudo em dia.')) + '</div></section></div>' +
      '<div class="nx-split"><section class="nx-card"><div class="nx-card-head"><h2>Últimas vendas</h2><a class="nx-btn is-sm" href="#vendas">Ver todas</a></div><div class="nx-table-wrap"><table class="nx-table"><thead><tr><th>Data</th><th>Viatura</th><th>Cliente</th><th class="r">Preço</th></tr></thead><tbody>' + ult + '</tbody></table></div></section>' +
      '<section class="nx-card"><div class="nx-card-head"><h2>Antiguidade do stock</h2></div>' + aging + '<p class="nx-note" style="margin-top:10px">Viaturas com mais de 90 dias consomem capital e margem. Meta habitual: rotação abaixo de 60 dias.</p></section></div>' };
  } };

  /* ================= Viaturas ================= */
  var vf = { q: '', estado: 'stock', comb: '' };
  function viaturaFields(v) {
    return [
      { name: 'marca', label: 'Marca', required: true, half: true }, { name: 'modelo', label: 'Modelo', required: true, half: true },
      { name: 'versao', label: 'Versão', half: true }, { name: 'matricula', label: 'Matrícula', required: true, half: true, placeholder: 'AA-00-AA' },
      { name: 'ano', label: 'Ano', type: 'number', required: true, half: true, min: 1980 }, { name: 'km', label: 'Quilómetros', type: 'number', required: true, half: true, min: 0 },
      { name: 'combustivel', label: 'Combustível', type: 'select', options: COMB, half: true }, { name: 'caixa', label: 'Caixa', type: 'select', options: ['Manual', 'Automática'], half: true },
      { name: 'cor', label: 'Cor', type: 'select', options: CORES, half: true }, { name: 'origem', label: 'Origem', type: 'select', options: ['Retoma', 'Particular', 'Leilão', 'Importação', 'Ex-renting'], half: true },
      { name: 'precoCompra', label: 'Preço de compra (€)', type: 'number', required: true, half: true, min: 0 }, { name: 'precoVenda', label: 'Preço de venda (€)', type: 'number', required: true, half: true, min: 0 },
      { name: 'regimeIva', label: 'Regime de IVA', type: 'select', options: [['margem', 'Regime da margem (2.ª mão)'], ['geral', 'Regime geral (IVA dedutível)']], half: true },
      { name: 'dataEntrada', label: 'Data de entrada', type: 'date', required: true, half: true },
      { name: 'estado', label: 'Estado', type: 'select', options: Object.keys(L.ESTADOS).filter(function (k) { return k !== 'vendido' || (v && v.estado === 'vendido'); }).map(function (k) { return [k, L.ESTADOS[k][0]]; }), half: true },
      { name: 'inspecaoAte', label: 'Inspeção válida até', type: 'date', half: true },
      { name: 'notas', label: 'Notas internas', type: 'textarea' }
    ];
  }
  function editViatura(v) {
    UI.formModal({ title: v ? 'Editar viatura' : 'Nova viatura', fields: viaturaFields(v), values: v || { dataEntrada: U.today(), estado: 'preparacao', regimeIva: 'margem', ano: +U.today().slice(0, 4) - 5 }, onSubmit: function (val) {
      val.matricula = val.matricula.toUpperCase();
      if (v) { S.update('viaturas', v.id, val); UI.toast('Viatura atualizada'); App.refresh(); }
      else { val.despesas = []; val.dataVenda = null; var n = S.insert('viaturas', val); UI.toast('Viatura adicionada ao stock'); App.go('viatura-' + n.id); }
    } });
  }
  R.viaturas = { render: function () {
    var hoje = U.today();
    function rows() {
      var q = vf.q.toLowerCase(), list = S.list('viaturas').filter(function (v) {
        if (vf.estado === 'stock' ? !L.emStock(v) : vf.estado && v.estado !== vf.estado) return false;
        if (vf.comb && v.combustivel !== vf.comb) return false;
        return !q || (v.marca + ' ' + v.modelo + ' ' + v.versao + ' ' + v.matricula).toLowerCase().indexOf(q) >= 0;
      }).sort(function (a, b) { return a.dataEntrada < b.dataEntrada ? 1 : -1; });
      if (!list.length) return '<tr><td colspan="9">' + UI.empty('Nenhuma viatura corresponde aos filtros.') + '</td></tr>';
      return list.map(function (v) { var r = L.resultado(v), dias = L.diasStock(v, hoje);
        return '<tr data-href="viatura-' + v.id + '"><td>' + vehCell(v) + '</td><td class="nx-num">' + v.ano + '<br><span class="nx-muted nx-small">' + U.num(v.km) + ' km</span></td><td>' + esc(v.combustivel) + '<br><span class="nx-muted nx-small">' + esc(v.caixa) + '</span></td><td>' + estadoBadge(v) + '</td><td class="r nx-num' + (L.emStock(v) && dias > 90 ? ' nx-late' : '') + '">' + dias + '</td><td class="r">' + money(v.precoVenda) + '</td>' +
          (fin() ? '<td class="r">' + money(r.custo) + '</td><td class="r">' + money(r.liquida, true) + '<br><span class="nx-muted nx-small nx-num">' + U.pct(r.pct) + '</span></td>' : '') + '</tr>'; }).join('');
    }
    return { title: 'Viaturas', html:
      '<div class="nx-spread"><div class="nx-toolbar" style="flex:1"><input class="nx-input" id="vf-q" type="search" placeholder="Procurar marca, modelo ou matrícula" value="' + esc(vf.q) + '" aria-label="Procurar">' +
      '<select class="nx-select" id="vf-estado" aria-label="Estado"><option value="stock">Em stock</option><option value="">Todas</option>' + Object.keys(L.ESTADOS).map(function (k) { return '<option value="' + k + '">' + L.ESTADOS[k][0] + '</option>'; }).join('') + '</select>' +
      '<select class="nx-select" id="vf-comb" aria-label="Combustível"><option value="">Combustível</option>' + COMB.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></div>' +
      (fin() ? '<button class="nx-btn is-primary" data-act="nova">' + UI.icon('mais') + 'Nova viatura</button>' : '') + '</div>' +
      '<section class="nx-card"><div class="nx-table-wrap" style="margin-top:-16px;border-top:0"><table class="nx-table"><thead><tr><th>Viatura</th><th>Ano / km</th><th>Motorização</th><th>Estado</th><th class="r">Dias</th><th class="r">Preço</th>' + (fin() ? '<th class="r">Custo total</th><th class="r">Margem líq. est.</th>' : '') + '</tr></thead><tbody id="vf-rows">' + rows() + '</tbody></table></div></section>',
      actions: { nova: function () { editViatura(null); } },
      mount: function (el) {
        el.querySelector('#vf-estado').value = vf.estado; el.querySelector('#vf-comb').value = vf.comb;
        function upd() { vf.q = el.querySelector('#vf-q').value; vf.estado = el.querySelector('#vf-estado').value; vf.comb = el.querySelector('#vf-comb').value; el.querySelector('#vf-rows').innerHTML = rows(); }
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
    var hoje = U.today(), r = L.resultado(v), venda = S.list('vendas').find(function (s) { return s.viaturaId === id; });
    var leads = S.list('leads').filter(function (l) { return l.viaturaId === id; });
    var finHtml = '';
    if (fin()) {
      var desp = (v.despesas || []).map(function (d) { return '<tr><td>' + esc(d.tipo) + '</td><td>' + esc(d.descricao) + '</td><td class="nx-num">' + U.fmtDate(d.data) + '</td><td class="r">' + money(d.valor) + '</td><td class="r"><button class="nx-btn is-ghost is-sm" data-act="rmDesp" data-id="' + d.id + '" aria-label="Remover despesa">' + UI.icon('lixo') + '</button></td></tr>'; }).join('');
      finHtml = '<div class="nx-grid c2"><section class="nx-card"><div class="nx-card-head"><h2>Rentabilidade</h2>' + UI.badge(v.regimeIva === 'geral' ? 'Regime geral' : 'Regime da margem', 'info') + '</div>' +
        (L.emStock(v) ? '<div class="nx-field" style="margin-bottom:12px"><label for="sim-preco">Simular preço negociado (€)</label><input class="nx-input nx-num" id="sim-preco" type="number" step="50" value="' + v.precoVenda + '"><span class="hint">Preço mínimo sem prejuízo: <b class="nx-num">' + U.eur(L.precoMinimo(v, 0)) + '</b></span></div>' : '') +
        '<div class="nx-fin" id="fin-box"></div><p class="nx-note" style="margin-top:12px">Estimativa de gestão com IVA a 23 %. Não substitui o apuramento do contabilista certificado.</p></section>' +
        '<section class="nx-card"><div class="nx-card-head"><h2>Custos de preparação</h2><button class="nx-btn is-sm" data-act="addDesp">' + UI.icon('mais') + 'Despesa</button></div><div class="nx-table-wrap"><table class="nx-table"><thead><tr><th>Tipo</th><th>Descrição</th><th>Data</th><th class="r">Valor</th><th></th></tr></thead><tbody>' + (desp || '<tr><td colspan="5">' + UI.empty('Sem despesas registadas.') + '</td></tr>') + '</tbody><tfoot><tr><td colspan="3">Total de despesas</td><td class="r">' + money(L.despesas(v)) + '</td><td></td></tr></tfoot></table></div></section></div>';
    }
    function finBox(preco) { var x = L.resultado(v, preco);
      return '<div><span>Preço de venda</span>' + money(x.preco) + '</div><div><span>Preço de compra</span>' + money(-v.precoCompra) + '</div><div><span>Despesas de preparação</span>' + money(-L.despesas(v)) + '</div><div><span>Margem bruta</span>' + money(x.bruta, true) + '</div><div><span>IVA estimado a entregar</span>' + money(-x.iva) + '</div><div class="total"><span>Margem líquida <span class="nx-muted nx-small">(' + U.pct(x.pct) + ')</span></span>' + money(x.liquida, true) + '</div>'; }
    return { title: L.nomeViatura(v), html:
      '<div class="nx-spread"><a class="nx-btn is-ghost" href="#viaturas">' + UI.icon('voltar') + 'Viaturas</a><div class="nx-row">' +
      (venda ? '<a class="nx-btn" href="#venda-' + venda.id + '">' + UI.icon('vendas') + 'Ver venda</a>' : '<button class="nx-btn is-primary" data-act="vender">' + UI.icon('vendas') + 'Registar venda</button>') +
      (fin() ? '<button class="nx-btn" data-act="editar">' + UI.icon('editar') + 'Editar</button>' : '') + '</div></div>' +
      '<section class="nx-card"><div class="nx-row" style="align-items:flex-start;gap:20px"><div style="flex:1 1 220px;max-width:300px">' + UI.carThumb(v.cor, true) + '</div><div style="flex:2 1 320px;display:flex;flex-direction:column;gap:14px"><div class="nx-spread"><div><h2 style="font-size:19px">' + esc(L.nomeViatura(v)) + '</h2><span class="nx-muted">' + esc(v.versao) + '</span></div><div style="text-align:right"><div class="nx-kpi-value">' + U.eur(v.precoVenda) + '</div>' + estadoBadge(v) + '</div></div>' +
      '<dl class="nx-dl"><div><dt>Matrícula</dt><dd class="nx-num">' + esc(v.matricula) + '</dd></div><div><dt>Ano</dt><dd class="nx-num">' + (v.mes ? String(v.mes).padStart(2, '0') + '/' : '') + v.ano + '</dd></div><div><dt>Quilómetros</dt><dd class="nx-num">' + U.num(v.km) + ' km</dd></div><div><dt>Combustível</dt><dd>' + esc(v.combustivel) + '</dd></div><div><dt>Caixa</dt><dd>' + esc(v.caixa) + '</dd></div><div><dt>Cor</dt><dd>' + esc(v.cor) + '</dd></div><div><dt>Origem</dt><dd>' + esc(v.origem) + '</dd></div><div><dt>Entrada</dt><dd class="nx-num">' + U.fmtDate(v.dataEntrada) + '</dd></div><div><dt>Dias em stock</dt><dd class="nx-num">' + L.diasStock(v, hoje) + '</dd></div><div><dt>Inspeção até</dt><dd class="nx-num">' + U.fmtDate(v.inspecaoAte) + '</dd></div></dl>' +
      (v.notas ? '<p class="nx-note">' + esc(v.notas) + '</p>' : '') + '</div></div></section>' + finHtml +
      '<section class="nx-card"><div class="nx-card-head"><h2>Interessados nesta viatura</h2><a class="nx-btn is-sm" href="#leads">Ver leads</a></div>' + (leads.length ? '<div class="nx-list">' + leads.map(function (l) { var f = L.FASES.find(function (x) { return x[0] === l.fase; }); return '<div class="nx-spread"><span><b>' + esc(l.nome) + '</b> <span class="nx-muted nx-small">· ' + esc(l.origem) + ' · ' + esc(l.telefone) + '</span></span>' + UI.badge(f[1], l.fase === 'ganho' ? 'ok' : l.fase === 'perdido' ? 'crit' : 'info') + '</div>'; }).join('') + '</div>' : UI.empty('Ainda sem interessados registados.')) + '</section>',
      actions: {
        editar: function () { editViatura(v); },
        vender: function () { registarVenda(v); },
        addDesp: function () { UI.formModal({ title: 'Nova despesa', fields: [{ name: 'tipo', label: 'Tipo', type: 'select', options: ['Preparação', 'Mecânica', 'Chapa e pintura', 'Legalização', 'Transporte', 'Outro'], half: true }, { name: 'valor', label: 'Valor (€)', type: 'number', required: true, half: true, min: 0, step: '0.01' }, { name: 'descricao', label: 'Descrição', required: true }, { name: 'data', label: 'Data', type: 'date', required: true, half: true }], values: { data: U.today() }, onSubmit: function (d) { d.id = 'd' + Date.now().toString(36); S.update('viaturas', v.id, { despesas: (v.despesas || []).concat([d]) }); UI.toast('Despesa registada'); App.refresh(); } }); },
        rmDesp: function (did) { S.update('viaturas', v.id, { despesas: v.despesas.filter(function (d) { return d.id !== did; }) }); UI.toast('Despesa removida'); App.refresh(); }
      },
      mount: function (el) {
        var box = el.querySelector('#fin-box'); if (!box) return;
        box.innerHTML = finBox(venda ? venda.precoFinal : v.precoVenda);
        var sim = el.querySelector('#sim-preco'); if (sim) sim.addEventListener('input', function () { box.innerHTML = finBox(+sim.value || 0); });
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
  R.leads = { render: function () {
    var hoje = U.today(), leads = S.list('leads'), vm = byId(S.list('viaturas'));
    var cols = L.FASES.map(function (f) {
      var items = leads.filter(function (l) { return l.fase === f[0]; });
      return '<div class="nx-col" data-fase="' + f[0] + '"><div class="nx-col-head"><span>' + f[1] + '</span><span class="nx-badge">' + items.length + '</span></div>' + items.map(function (l) { var v = vm[l.viaturaId], late = l.proximaData && l.proximaData < hoje && L.FASES_ATIVAS.indexOf(l.fase) >= 0;
        return '<article class="nx-lead" draggable="true" data-lead="' + l.id + '"><div class="nx-spread"><b>' + esc(l.nome) + '</b><button class="nx-btn is-ghost is-sm" data-act="editar" data-id="' + l.id + '" aria-label="Editar lead">' + UI.icon('editar') + '</button></div><span class="nx-small">' + esc(v ? L.nomeViatura(v) : 'Viatura removida') + (v ? ' · <span class="nx-num">' + U.eur(v.precoVenda) + '</span>' : '') + '</span><span class="nx-muted nx-small">' + esc(l.origem) + ' · ' + esc(userName(l.vendedorId)) + '</span>' +
          (l.proximaAcao ? '<span class="nx-small' + (late ? ' nx-late' : '') + '">' + esc(l.proximaAcao) + ' · ' + U.fmtDate(l.proximaData) + (late ? ' (em atraso)' : '') + '</span>' : '') +
          '<select class="nx-select" data-move="' + l.id + '" aria-label="Mover para fase">' + L.FASES.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === l.fase ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></article>'; }).join('') + '</div>';
    }).join('');
    function move(id, fase) { S.update('leads', id, { fase: fase }); App.refresh(); }
    return { title: 'Leads', html:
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
      return '<tr data-href="venda-' + s.id + '"><td class="nx-num">' + U.fmtDate(s.data) + '</td><td>' + (v ? vehCell(v) : '—') + '</td><td>' + esc(c ? c.nome : '—') + '</td><td>' + esc(userName(s.vendedorId)) + '</td><td>' + esc(s.pagamento) + '</td><td class="nx-num">' + U.fmtDate(L.garantiaAte(s)) + '</td><td class="r">' + money(s.precoFinal) + '</td>' + (fin() ? '<td class="r">' + money(m, true) + '</td>' : '') + '</tr>'; }).join('');
    return { title: 'Vendas', html: '<section class="nx-card"><div class="nx-card-head"><h2>' + vendas.length + ' vendas registadas</h2><span class="nx-muted nx-small">Para registar uma venda, abra a viatura e escolha «Registar venda».</span></div><div class="nx-table-wrap"><table class="nx-table"><thead><tr><th>Data</th><th>Viatura</th><th>Cliente</th><th>Vendedor</th><th>Pagamento</th><th>Garantia até</th><th class="r">Preço final</th>' + (fin() ? '<th class="r">Margem líq.</th>' : '') + '</tr></thead><tbody>' + (rows || '<tr><td colspan="8">' + UI.empty('Ainda sem vendas.') + '</td></tr>') + '</tbody><tfoot><tr><td colspan="6">Total</td><td class="r">' + money(tot) + '</td>' + (fin() ? '<td class="r">' + money(totM, true) + '</td>' : '') + '</tr></tfoot></table></div></section>' };
  } };

  R.venda = { fallback: 'vendas', render: function (id) {
    var s = S.get('vendas', id); if (!s) return null;
    var v = S.get('viaturas', s.viaturaId) || {}, c = S.get('clientes', s.clienteId) || {}, e = S.settings();
    return { title: 'Resumo de venda', html:
      '<div class="nx-spread nx-noprint"><a class="nx-btn is-ghost" href="#vendas">' + UI.icon('voltar') + 'Vendas</a>' + (App.embedded ? '<span class="nx-muted nx-small">Impressão e PDF disponíveis na versão instalada.</span>' : '<button class="nx-btn is-primary" data-act="imprimir">' + UI.icon('imprimir') + 'Imprimir ou guardar PDF</button>') + '</div>' +
      '<article class="nx-doc"><div class="nx-doc-head"><div class="nx-row">' + App.logoHtml(e) + '<div><b style="font-size:16px">' + esc(e.nome) + '</b><div class="nx-muted nx-small">' + esc(e.morada || '') + '<br>NIF ' + esc(e.nif || '') + ' · ' + esc(e.telefone || '') + ' · ' + esc(e.email || '') + '</div></div></div><div style="text-align:right"><h2>Resumo de venda</h2><div class="nx-muted nx-small nx-num">N.º ' + esc(s.id.toUpperCase()) + ' · ' + U.fmtDate(s.data) + '</div></div></div>' +
      '<div class="nx-grid c2"><div><h3>Comprador</h3><p>' + esc(c.nome || '—') + '<br><span class="nx-muted">' + esc(c.telefone || '') + (c.email ? ' · ' + esc(c.email) : '') + '</span></p></div><div><h3>Vendedor</h3><p>' + esc(userName(s.vendedorId)) + '</p></div></div>' +
      '<div><h3>Viatura</h3><table><tbody><tr><td>Marca e modelo</td><td class="r"><b>' + esc((v.marca || '') + ' ' + (v.modelo || '') + ' ' + (v.versao || '')) + '</b></td></tr><tr><td>Matrícula</td><td class="r nx-num">' + esc(v.matricula || '—') + '</td></tr><tr><td>Ano · quilómetros</td><td class="r nx-num">' + (v.ano || '—') + ' · ' + U.num(v.km) + ' km</td></tr><tr><td>Combustível · caixa</td><td class="r">' + esc(v.combustivel || '') + ' · ' + esc(v.caixa || '') + '</td></tr></tbody></table></div>' +
      '<div><h3>Condições</h3><table><tbody><tr><td>Forma de pagamento</td><td class="r">' + esc(s.pagamento) + '</td></tr><tr><td>Garantia</td><td class="r">' + s.garantiaMeses + ' meses, até ' + U.fmtDate(L.garantiaAte(s)) + '</td></tr><tr><td><b>Preço final (IVA incluído)</b></td><td class="r nx-num"><b style="font-size:17px">' + U.eur(s.precoFinal) + '</b></td></tr></tbody></table></div>' +
      '<div class="nx-sign"><div>O vendedor</div><div>O comprador</div></div>' +
      '<p class="nx-muted nx-small">Documento interno sem valor fiscal. A fatura é emitida em programa de faturação certificado pela Autoridade Tributária.</p></article>',
      actions: { imprimir: function () { window.print(); } } };
  } };

  /* ================= Clientes ================= */
  function editCliente(c) {
    UI.formModal({ title: c ? 'Editar cliente' : 'Novo cliente', fields: [{ name: 'nome', label: 'Nome', required: true }, { name: 'telefone', label: 'Telefone', half: true }, { name: 'email', label: 'E-mail', type: 'email', half: true }, { name: 'localidade', label: 'Localidade', half: true }, { name: 'consentimento', label: 'Autoriza contactos de marketing (RGPD)', type: 'checkbox' }], values: c, onSubmit: function (val) { if (c) S.update('clientes', c.id, val); else S.insert('clientes', val); UI.toast(c ? 'Cliente atualizado' : 'Cliente criado'); App.refresh(); } });
  }
  R.clientes = { render: function () {
    var vendas = S.list('vendas'), vm = byId(S.list('viaturas'));
    var rows = S.list('clientes').sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt'); }).map(function (c) { var comp = vendas.filter(function (s) { return s.clienteId === c.id; });
      return '<tr><td><b>' + esc(c.nome) + '</b></td><td class="nx-num">' + esc(c.telefone || '—') + '<br><span class="nx-muted nx-small">' + esc(c.email || '') + '</span></td><td>' + esc(c.localidade || '—') + '</td><td>' + (comp.map(function (s) { return '<a href="#venda-' + s.id + '">' + esc(vm[s.viaturaId] ? L.nomeViatura(vm[s.viaturaId]) : 'Venda') + '</a>'; }).join(', ') || '<span class="nx-muted">—</span>') + '</td><td>' + UI.badge(c.consentimento ? 'Autorizado' : 'Sem autorização', c.consentimento ? 'ok' : '') + '</td><td class="r"><button class="nx-btn is-ghost is-sm" data-act="editar" data-id="' + c.id + '" aria-label="Editar cliente">' + UI.icon('editar') + '</button></td></tr>'; }).join('');
    return { title: 'Clientes', html: '<div class="nx-spread"><p class="nx-muted">Histórico de compras e autorização de contacto de cada cliente.</p><button class="nx-btn is-primary" data-act="novo">' + UI.icon('mais') + 'Novo cliente</button></div><section class="nx-card"><div class="nx-table-wrap" style="margin-top:-16px;border-top:0"><table class="nx-table"><thead><tr><th>Nome</th><th>Contacto</th><th>Localidade</th><th>Compras</th><th>Marketing</th><th></th></tr></thead><tbody>' + (rows || '<tr><td colspan="6">' + UI.empty('Ainda sem clientes.') + '</td></tr>') + '</tbody></table></div></section>',
      actions: { novo: function () { editCliente(null); }, editar: function (id) { editCliente(S.get('clientes', id)); } } };
  } };

  /* ================= Definições ================= */
  var SWATCHES = ['#0B6E8F', '#A8431A', '#1F5F3F', '#7A1F2B', '#3B3F8C', '#1A1F2B', '#C28A00'];
  R.definicoes = { perm: 'definicoes', render: function () {
    var s = S.settings();
    var fields = [{ name: 'nome', label: 'Nome da empresa', required: true }, { name: 'nif', label: 'NIF', half: true }, { name: 'telefone', label: 'Telefone', half: true }, { name: 'email', label: 'E-mail', half: true }, { name: 'garantiaMeses', label: 'Garantia por omissão', type: 'select', options: [[18, '18 meses'], [36, '36 meses']], half: true }, { name: 'morada', label: 'Morada' }];
    return { title: 'Definições', html:
      '<div class="nx-grid c2"><section class="nx-card"><div class="nx-card-head"><h2>Identidade da empresa</h2></div><div id="def-form">' + UI.fieldsHtml(fields, s) + '</div>' +
      '<div class="nx-field" style="margin-top:12px"><label for="def-cor">Cor da marca</label><div class="nx-row"><input type="color" id="def-cor" value="' + esc(s.cor) + '" style="width:44px;height:34px;padding:0;border:1px solid var(--line);border-radius:8px;background:none"><div class="nx-swatches">' + SWATCHES.map(function (c) { return '<button type="button" data-act="cor" data-id="' + c + '" style="background:' + c + '" aria-label="Cor ' + c + '"></button>'; }).join('') + '</div></div></div>' +
      '<div class="nx-field" style="margin-top:12px"><label for="def-logo">Logótipo (PNG, JPG ou SVG até 300 KB)</label><div class="nx-row">' + App.logoHtml(s) + '<input type="file" id="def-logo" accept="image/png,image/jpeg,image/svg+xml" class="nx-input" style="flex:1">' + (s.logo ? '<button class="nx-btn is-sm" data-act="rmLogo">Remover</button>' : '') + '</div></div>' +
      '<div class="nx-row" style="margin-top:16px"><button class="nx-btn is-primary" data-act="guardar">Guardar alterações</button></div></section>' +
      '<section class="nx-card"><div class="nx-card-head"><h2>Dados de demonstração</h2></div><p class="nx-muted">Repõe viaturas, leads, vendas, clientes e identidade desta empresa para o estado inicial. As alterações feitas durante a apresentação são apagadas.</p><div class="nx-row" style="margin-top:14px"><button class="nx-btn is-danger" data-act="repor">Repor dados de demonstração</button><a class="nx-btn" href="#demo">' + UI.icon('info') + 'O que é demonstração?</a></div>' +
      '<p class="nx-note" style="margin-top:16px">Os dados desta demonstração ficam apenas neste navegador e renovam-se automaticamente ao fim de 7 dias.</p></section></div>',
      actions: {
        cor: function (c) { document.getElementById('def-cor').value = c; App.applyBrand(c); },
        guardar: function () { var form = document.querySelector('#def-form form'); if (!form.checkValidity()) { form.reportValidity(); return; } var val = UI.readForm(form, fields); val.garantiaMeses = +val.garantiaMeses; val.cor = document.getElementById('def-cor').value; S.settings(val); UI.toast('Definições guardadas'); App.refresh(); },
        rmLogo: function () { S.settings({ logo: null }); App.refresh(); },
        repor: function () { UI.confirm('Repor dados de demonstração', 'Todas as alterações feitas nesta empresa serão apagadas. Continuar?', 'Repor dados', function () { S.reset(); App.applyBrand(S.settings().cor); UI.toast('Dados repostos'); App.refresh(); }, true); }
      },
      mount: function (el) {
        el.querySelector('#def-cor').addEventListener('input', function (e) { App.applyBrand(e.target.value); });
        el.querySelector('#def-logo').addEventListener('change', function (e) { var f = e.target.files[0]; if (!f) return; if (f.size > 300 * 1024) { UI.toast('Ficheiro acima de 300 KB. Escolha uma imagem mais leve.'); e.target.value = ''; return; } var rd = new FileReader(); rd.onload = function () { S.settings({ logo: rd.result }); UI.toast('Logótipo atualizado'); App.refresh(); }; rd.readAsDataURL(f); });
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
      ['Fotografias das viaturas', 'warn', 'Demonstração', 'Ilustração genérica. Em produção: carregamento de fotografias reais.'],
      ['Resumo de venda imprimível', 'warn', 'Demonstração', 'Documento interno. A faturação é sempre feita em programa certificado pela AT; a ligação a esse programa é um módulo opcional.'],
      ['Publicação em portais de anúncios, financiamento e assinatura digital', '', 'Não incluído', 'Desenvolvido à medida, se o cliente o pedir.']
    ];
    return { title: 'Sobre esta demonstração', html: '<section class="nx-card"><div class="nx-card-head"><h2>O que está pronto e o que é demonstração</h2></div><p class="nx-muted" style="max-width:70ch;margin-bottom:14px">Esta versão serve para mostrar o produto a funcionar. Empresas, pessoas, contactos e matrículas são inventados. A tabela indica o que passa diretamente para a versão do cliente e o que é configurado na instalação.</p><div class="nx-table-wrap"><table class="nx-table"><thead><tr><th>Funcionalidade</th><th>Estado</th><th>Na versão do cliente</th></tr></thead><tbody>' + linhas.map(function (l) { return '<tr><td><b>' + esc(l[0]) + '</b></td><td>' + UI.badge(l[2], l[1]) + '</td><td class="nx-muted">' + esc(l[3]) + '</td></tr>'; }).join('') + '</tbody></table></div></section>' };
  } };
})();
