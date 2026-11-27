/* Noveraxis App — shell comum: entrada, navegação, pesquisa, notificações, tema e marca do cliente.
   Cada produto chama NX.app.start(config) com as suas rotas. */
(function () {
  'use strict';
  var NX = window.NX, U = NX.util, UI = NX.ui, esc = U.esc;
  var cfg, rootEl, current = null;
  var App = NX.app = {};
  App.embedded = !!window.NX_EMBED; // true quando publicado em visualizador que bloqueia impressão/descargas
  App.SWATCHES = ['#0B6E8F', '#1D4ED8', '#B4431A', '#16794C', '#8B1E3F', '#6D3FC4', '#C28A00', '#1B2333'];

  /* Marca: aplica cor e calcula cor de texto legível sobre ela */
  App.applyBrand = function (cor) {
    var c = /^#[0-9a-f]{6}$/i.test(cor || '') ? cor : '#0B6E8F';
    var r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
    document.documentElement.style.setProperty('--brand', c);
    document.documentElement.style.setProperty('--brand-fg', (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.66 ? '#0E1626' : '#FFFFFF');
  };
  App.logoHtml = function (s) { return '<span class="nx-logo">' + (s.logo ? '<img src="' + esc(s.logo) + '" alt="">' : esc(U.initials(s.nome))) + '</span>'; };
  App.isDark = function () { var t = document.documentElement.getAttribute('data-theme'); return t ? t === 'dark' : !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); };
  function setTheme(t) { document.documentElement.setAttribute('data-theme', t); NX.store.global.set('tema', t); }

  function parseHash() { var h = location.hash.replace(/^#/, ''), i = h.indexOf('-'); return i < 0 ? { name: h, id: null } : { name: h.slice(0, i), id: h.slice(i + 1) }; }
  App.go = function (hash) { if (location.hash === '#' + hash) App.refresh(); else location.hash = hash; };
  App.refresh = function () { render(true); };

  function swatchesHtml(cor) { return '<div class="nx-swatches">' + App.SWATCHES.map(function (c) { return '<button type="button" data-cor="' + c + '" style="background:' + c + '" aria-label="Cor ' + c + '" aria-pressed="' + (c.toLowerCase() === String(cor).toLowerCase()) + '"></button>'; }).join('') + '<input type="color" data-corlivre value="' + esc(cor) + '" aria-label="Outra cor"></div>'; }
  function bindSwatches(el, onPick) {
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-cor]'); if (!b) return; Array.prototype.forEach.call(el.querySelectorAll('[data-cor]'), function (x) { x.setAttribute('aria-pressed', x === b); }); el.querySelector('[data-corlivre]').value = b.dataset.cor; onPick(b.dataset.cor); });
    el.querySelector('[data-corlivre]').addEventListener('input', function (e) { Array.prototype.forEach.call(el.querySelectorAll('[data-cor]'), function (x) { x.setAttribute('aria-pressed', 'false'); }); onPick(e.target.value); });
  }

  /* ---------- Personalização rápida (nome, cor, logótipo do cliente) ---------- */
  App.personalizar = function () {
    var s = NX.store.settings(), draft = { nome: s.nome, cor: s.cor, logo: s.logo }, saved = false;
    var m = UI.modal({ title: 'Personalizar para o cliente', onClose: function () { if (!saved) App.applyBrand(s.cor); },
      body: '<p class="nx-muted" style="margin-bottom:14px">Escreva o nome da empresa do cliente e escolha a cor da marca. Tudo muda de imediato: menu, documentos e ecrã de entrada.</p>' +
        '<div class="nx-form"><div class="nx-field"><label for="pz-nome">Nome da empresa</label><input class="nx-input" id="pz-nome" value="' + esc(s.nome) + '" maxlength="60" style="font-weight:600;font-size:15px"></div>' +
        '<div class="nx-field"><label>Cor da marca</label>' + swatchesHtml(s.cor) + '</div>' +
        '<div class="nx-field"><label for="pz-logo">Logótipo (opcional — PNG, JPG ou SVG até 300 KB)</label><input type="file" id="pz-logo" accept="image/png,image/jpeg,image/svg+xml" class="nx-input"><span class="hint">Sem logótipo, são usadas as iniciais do nome.</span></div></div>',
      actions: [{ label: 'Cancelar' }, { label: 'Aplicar', kind: 'primary', onClick: function (ov) {
        var nome = ov.querySelector('#pz-nome').value.trim(); if (!nome) { ov.querySelector('#pz-nome').focus(); return false; }
        saved = true; NX.store.settings({ nome: nome, cor: draft.cor, logo: draft.logo }); App.applyBrand(draft.cor); UI.toast('Agora é o software de ' + nome); App.refresh();
      } }] });
    bindSwatches(m.el, function (c) { draft.cor = c; App.applyBrand(c); });
    m.el.querySelector('#pz-logo').addEventListener('change', function (e) { var f = e.target.files[0]; if (!f) return; if (f.size > 300 * 1024) { UI.toast('Ficheiro acima de 300 KB. Escolha uma imagem mais leve.'); e.target.value = ''; return; } var rd = new FileReader(); rd.onload = function () { draft.logo = rd.result; }; rd.readAsDataURL(f); });
  };

  /* ---------- Entrada ---------- */
  function renderLogin() {
    var sel = {};
    function pickTenant(id) { var t = cfg.tenants.find(function (x) { return x.id === id; }), saved = NX.store.peekSettings(cfg.product, id) || t.branding; sel = { tenant: id, user: t.users[0].id, nome: saved.nome, cor: saved.cor, base: saved }; App.applyBrand(sel.cor); }
    pickTenant(cfg.tenants[0].id);
    function paint() {
      var t = cfg.tenants.find(function (x) { return x.id === sel.tenant; });
      rootEl.innerHTML = '<div class="nx-login"><section class="nx-login-hero"><div><div class="nx-row" style="gap:12px;margin-bottom:clamp(20px,5vw,56px)"><span class="nx-logo" id="lg-logo">' + esc(U.initials(sel.nome)) + '</span><span style="font:600 13px var(--font-display);letter-spacing:.04em;opacity:.85">' + esc(cfg.nome) + '</span></div>' +
        '<h1 id="lg-nome">' + esc(sel.nome) + '</h1><p>' + esc(cfg.descricao) + '</p></div>' +
        '<div class="nx-login-art">' + UI.carSvg('suv', '#D9DEE6') + '</div>' +
        '<div class="nx-login-feats">' + cfg.destaques.map(function (d) { return '<span>' + UI.icon(d[0]) + esc(d[1]) + '</span>'; }).join('') + '</div></section>' +
        '<section class="nx-login-side"><div class="nx-login-card"><div><h2>Bem-vindo</h2><p class="nx-muted">Escolha o perfil para entrar.</p></div>' +
        '<div class="nx-custom"><div class="nx-field"><label for="lg-input">Nome da empresa do cliente</label><input class="nx-input" id="lg-input" value="' + esc(sel.nome) + '" maxlength="60" placeholder="Ex.: Stand do cliente" autocomplete="off"></div><div class="nx-field"><label>Cor da marca</label>' + swatchesHtml(sel.cor) + '</div></div>' +
        '<div><h3 style="margin-bottom:8px">Perfil de acesso</h3><div class="nx-pick">' + t.users.map(function (u) {
          return '<button type="button" data-user="' + u.id + '" aria-pressed="' + (u.id === sel.user) + '">' + UI.avatar(u.nome) + '<span><b>' + esc(u.nome) + '</b><span class="nx-muted nx-small">' + (u.papel === 'admin' ? 'Administração · acesso total' : 'Vendas · sem custos nem margens') + '</span></span></button>';
        }).join('') + '</div></div>' +
        '<button class="nx-btn is-primary" id="nx-entrar" type="button" style="padding:13px;font-size:15px">Entrar ' + UI.icon('seta') + '</button>' +
        '<div class="nx-spread nx-small nx-muted"><span>Dados de exemplo:</span><div class="nx-seg">' + cfg.tenants.map(function (x) { return '<button type="button" data-tenant="' + x.id + '" aria-pressed="' + (x.id === sel.tenant) + '">' + esc(x.rotulo) + '</button>'; }).join('') + '</div></div>' +
        '<p class="nx-small nx-muted">Demonstração com dados fictícios. Na versão do cliente, a entrada faz-se com e-mail e palavra-passe.</p></div></section></div>';
      bindSwatches(rootEl.querySelector('.nx-custom'), function (c) { sel.cor = c; App.applyBrand(c); });
      rootEl.querySelector('#lg-input').addEventListener('input', function (e) { sel.nome = e.target.value; var n = sel.nome.trim() || 'A sua empresa'; rootEl.querySelector('#lg-nome').textContent = n; rootEl.querySelector('#lg-logo').textContent = U.initials(n); });
    }
    paint();
    rootEl.onclick = function (e) {
      var bt = e.target.closest('[data-tenant]'), bu = e.target.closest('[data-user]');
      if (bt) { pickTenant(bt.dataset.tenant); paint(); }
      else if (bu) { sel.user = bu.dataset.user; Array.prototype.forEach.call(rootEl.querySelectorAll('[data-user]'), function (x) { x.setAttribute('aria-pressed', x === bu); }); }
      else if (e.target.closest('#nx-entrar')) {
        NX.auth.login(sel.tenant, sel.user); rootEl.onclick = null; openStore();
        var nome = sel.nome.trim() || sel.base.nome, s = NX.store.settings();
        if (nome !== s.nome || sel.cor !== s.cor) { NX.store.settings({ nome: nome, cor: sel.cor }); App.applyBrand(sel.cor); }
        location.hash = cfg.home; render();
      }
    };
  }

  /* ---------- Shell ---------- */
  function openStore() {
    var s = NX.auth.session();
    NX.store.open({ product: cfg.product, tenantId: s.tenantId, version: cfg.dataVersion, seed: cfg.seed });
    App.applyBrand(NX.store.settings().cor);
  }
  function dataLonga() { var s = new Date().toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' }); return s.charAt(0).toUpperCase() + s.slice(1); }
  function alertsHtml(list) { return list.length ? list.map(function (a) { return '<a class="nx-alert" href="#' + a.href + '"><span class="nx-chipico ' + a.tone + '">' + UI.icon(a.tone === 'info' ? 'relogio' : 'alerta') + '</span><span><b>' + esc(a.title) + '</b><span class="nx-muted nx-small">' + esc(a.text) + '</span></span></a>'; }).join('') : UI.empty('Sem alertas. Tudo em dia.'); }
  App.alertsHtml = alertsHtml;
  function shellHtml(route, title, sub) {
    var s = NX.store.settings(), u = NX.auth.user(), alerts = cfg.alerts ? cfg.alerts() : [], grupo = null;
    var nav = cfg.nav.filter(function (n) { return !n.perm || NX.auth.can(n.perm); }).map(function (n) {
      var count = n.count ? n.count() : 0, head = n.grupo !== grupo ? '<div class="nx-nav-label">' + esc(grupo = n.grupo) + '</div>' : '';
      return head + '<a href="#' + n.route + '"' + (n.match.indexOf(route) >= 0 ? ' aria-current="page"' : '') + '>' + UI.icon(n.icon) + '<span>' + esc(n.label) + '</span>' + (count ? '<span class="nx-count">' + count + '</span>' : '') + '</a>';
    }).join('');
    return '<div class="nx-shell"><aside class="nx-side"><div class="nx-brand">' + App.logoHtml(s) + '<div><div class="nx-brand-name">' + esc(s.nome) + '</div><div class="nx-brand-sub">' + esc(cfg.nomeCurto) + '</div></div></div>' +
      '<nav class="nx-nav" aria-label="Principal">' + nav + '</nav>' +
      '<div class="nx-side-foot"><div class="nx-side-card"><b>Versão de demonstração</b><span>Dados fictícios, guardados neste navegador.</span><a href="#demo">O que está incluído</a></div>' +
      '<div class="nx-user">' + UI.avatar(u.nome) + '<span><b>' + esc(u.nome) + '</b>' + (u.papel === 'admin' ? 'Administração' : 'Vendas') + '</span><button type="button" data-shell="sair" aria-label="Terminar sessão" data-tip="Terminar sessão">' + UI.icon('sair') + '</button></div></div></aside>' +
      '<div class="nx-main"><header class="nx-top"><button class="nx-iconbtn nx-menu-btn" type="button" data-shell="menu" aria-label="Abrir menu">' + UI.icon('menu') + '</button>' +
      '<div class="nx-top-title"><h1>' + esc(title) + '</h1><span>' + esc(sub || dataLonga()) + '</span></div>' +
      (cfg.search ? '<div class="nx-search">' + UI.icon('procurar') + '<input type="search" id="nx-q" placeholder="' + esc(cfg.searchHint) + '" aria-label="Pesquisar" autocomplete="off"><div class="nx-pop" id="nx-q-pop" hidden></div></div>' : '') +
      '<div class="nx-top-actions"><button class="nx-iconbtn" type="button" data-shell="personalizar" aria-label="Personalizar para o cliente" data-tip="Personalizar nome, cor e logótipo">' + UI.icon('paleta') + '</button>' +
      '<button class="nx-iconbtn" type="button" data-shell="tema" aria-label="Alternar tema claro/escuro" data-tip="Tema claro ou escuro">' + UI.icon(App.isDark() ? 'sol' : 'lua') + '</button>' +
      '<div class="nx-popwrap"><button class="nx-iconbtn" type="button" data-shell="alertas" aria-label="Alertas" aria-expanded="false">' + UI.icon('sino') + (alerts.length ? '<span class="dot">' + alerts.length + '</span>' : '') + '</button><div class="nx-pop" id="nx-alertas" hidden><div class="nx-pop-head">A precisar de atenção ' + UI.badge(alerts.length + '', alerts.length ? 'warn' : 'ok') + '</div>' + alertsHtml(alerts) + '</div></div></div></header>' +
      '<main class="nx-page" id="nx-view"></main></div></div>';
  }
  function render(keepScroll) {
    if (!NX.auth.session()) return renderLogin();
    var h = parseHash(), def = cfg.routes[h.name];
    if (!def || (def.perm && !NX.auth.can(def.perm))) { if (h.name !== cfg.home) location.hash = cfg.home; return; }
    var y = keepScroll ? window.scrollY : 0, out = def.render(h.id);
    if (!out) { location.hash = def.fallback || cfg.home; return; }
    rootEl.innerHTML = shellHtml(h.name, out.title, out.sub);
    var view = rootEl.querySelector('#nx-view');
    view.innerHTML = out.html;
    current = { def: def, id: h.id, actions: out.actions || {} };
    if (out.mount) out.mount(view);
    if (!keepScroll) UI.countUp(view);
    var q = rootEl.querySelector('#nx-q');
    if (q) q.addEventListener('input', function () {
      var pop = rootEl.querySelector('#nx-q-pop'), res = q.value.trim().length >= 2 ? cfg.search(q.value.trim().toLowerCase()) : null;
      pop.hidden = !res; if (res) pop.innerHTML = res.length ? res.slice(0, 8).map(function (r) { return '<a href="#' + r.href + '"><span class="nx-chipico" style="width:32px;height:32px;border-radius:9px">' + UI.icon(r.icon) + '</span><span><b>' + esc(r.label) + '</b><span class="nx-muted nx-small">' + esc(r.sub) + '</span></span></a>'; }).join('') : UI.empty('Sem resultados para «' + q.value.trim() + '».');
    });
    window.scrollTo(0, y);
  }

  document.addEventListener('click', function (e) {
    if (!rootEl) return;
    var pops = rootEl.querySelectorAll('.nx-pop:not([hidden])'), sh = e.target.closest('[data-shell]');
    Array.prototype.forEach.call(pops, function (p) { if (!p.parentNode.contains(e.target) || e.target.closest('a')) p.hidden = true; });
    if (sh) {
      var k = sh.dataset.shell;
      if (k === 'menu') rootEl.querySelector('.nx-shell').classList.toggle('is-open');
      else if (k === 'sair') { NX.auth.logout(); history.replaceState(null, '', location.pathname + location.search); render(); }
      else if (k === 'tema') { setTheme(App.isDark() ? 'light' : 'dark'); App.refresh(); }
      else if (k === 'personalizar') App.personalizar();
      else if (k === 'alertas') { var p = rootEl.querySelector('#nx-alertas'); p.hidden = !p.hidden; }
      return;
    }
    var shell = rootEl.querySelector('.nx-shell.is-open');
    if (shell && (!e.target.closest('.nx-side') || e.target.closest('.nx-side a'))) shell.classList.remove('is-open');
    var act = e.target.closest('[data-act]');
    if (act && current && current.actions[act.dataset.act]) { e.preventDefault(); current.actions[act.dataset.act](act.dataset.id, act); return; }
    var row = e.target.closest('[data-href]');
    if (row && !e.target.closest('a, button, select, input')) App.go(row.dataset.href);
  });
  window.addEventListener('hashchange', function () { if (rootEl) render(); });

  App.start = function (config) {
    cfg = App.config = config; rootEl = document.getElementById('nx-root');
    document.title = cfg.nome;
    var tema = NX.store.global.get('tema'); if (tema) document.documentElement.setAttribute('data-theme', tema);
    NX.auth.init(cfg);
    if (NX.auth.session()) { openStore(); if (!location.hash) location.hash = cfg.home; render(); } else renderLogin();
  };
})();
