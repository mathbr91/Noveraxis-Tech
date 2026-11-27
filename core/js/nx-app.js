/* Noveraxis App — shell comum: login, navegação, encaminhamento por hash, marca do cliente.
   Cada produto chama NX.app.start(config) com as suas rotas. */
(function () {
  'use strict';
  var NX = window.NX, U = NX.util, UI = NX.ui, esc = U.esc;
  var cfg, rootEl, current = null;
  var App = NX.app = {};
  App.embedded = !!window.NX_EMBED; // true quando publicado em visualizador que bloqueia impressão/descargas

  /* Marca: aplica cor e calcula cor de texto legível sobre ela */
  App.applyBrand = function (cor) {
    var c = /^#[0-9a-f]{6}$/i.test(cor || '') ? cor : '#0B6E8F';
    var r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
    var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    document.documentElement.style.setProperty('--brand', c);
    document.documentElement.style.setProperty('--brand-fg', lum > 0.62 ? '#111A27' : '#FFFFFF');
  };
  App.logoHtml = function (s) { return '<span class="nx-logo">' + (s.logo ? '<img src="' + esc(s.logo) + '" alt="">' : esc(U.initials(s.nome))) + '</span>'; };

  function parseHash() { var h = location.hash.replace(/^#/, ''), i = h.indexOf('-'); return i < 0 ? { name: h, id: null } : { name: h.slice(0, i), id: h.slice(i + 1) }; }
  App.go = function (hash) { if (location.hash === '#' + hash) App.refresh(); else location.hash = hash; };
  App.refresh = function () { render(true); };

  /* ---------- Login (demonstração) ---------- */
  function renderLogin() {
    var sel = { tenant: cfg.tenants[0].id, user: cfg.tenants[0].users[0].id };
    App.applyBrand(cfg.tenants[0].branding.cor);
    function paint() {
      var t = cfg.tenants.find(function (x) { return x.id === sel.tenant; });
      rootEl.innerHTML = '<div class="nx-login"><div class="nx-login-card">' +
        '<div><span class="nx-demo-pill">Demonstração</span><h1 style="margin-top:10px">' + esc(cfg.nome) + '</h1><p class="nx-muted">' + esc(cfg.descricao) + '</p></div>' +
        '<div><h3 style="margin-bottom:8px">Empresa</h3><div class="nx-pick">' + cfg.tenants.map(function (x) {
          return '<button type="button" data-tenant="' + x.id + '" style="--pick:' + x.branding.cor + '" aria-pressed="' + (x.id === sel.tenant) + '"><span class="nx-logo" style="background:' + x.branding.cor + ';color:#fff">' + esc(U.initials(x.branding.nome)) + '</span><span><b>' + esc(x.branding.nome) + '</b><span class="nx-muted nx-small">' + esc(x.branding.localidade) + '</span></span></button>';
        }).join('') + '</div></div>' +
        '<div><h3 style="margin-bottom:8px">Perfil de acesso</h3><div class="nx-pick">' + t.users.map(function (u) {
          return '<button type="button" data-user="' + u.id + '" aria-pressed="' + (u.id === sel.user) + '"><span class="nx-avatar" style="background:var(--surface-2);color:var(--fg)">' + esc(U.initials(u.nome)) + '</span><span><b>' + esc(u.nome) + '</b><span class="nx-muted nx-small">' + (u.papel === 'admin' ? 'Administração — acesso total' : 'Vendas — sem custos nem margens') + '</span></span></button>';
        }).join('') + '</div></div>' +
        '<button class="nx-btn is-primary" id="nx-entrar" type="button">Entrar na demonstração</button>' +
        '<p class="nx-note">Acesso simplificado para demonstração: empresas, pessoas e viaturas são fictícias. Em produção, cada utilizador entra com e-mail e palavra-passe e só vê os dados da sua empresa.</p>' +
        '</div></div>';
    }
    paint();
    rootEl.onclick = function (e) {
      var bt = e.target.closest('[data-tenant]'), bu = e.target.closest('[data-user]');
      if (bt) { sel.tenant = bt.dataset.tenant; var t = cfg.tenants.find(function (x) { return x.id === sel.tenant; }); sel.user = t.users[0].id; App.applyBrand(t.branding.cor); paint(); }
      else if (bu) { sel.user = bu.dataset.user; paint(); }
      else if (e.target.closest('#nx-entrar')) { NX.auth.login(sel.tenant, sel.user); rootEl.onclick = null; boot(); }
    };
  }

  /* ---------- Shell ---------- */
  function openStore() {
    var s = NX.auth.session();
    NX.store.open({ product: cfg.product, tenantId: s.tenantId, version: cfg.dataVersion, seed: cfg.seed });
    App.applyBrand(NX.store.settings().cor);
  }
  function shellHtml(route, title) {
    var s = NX.store.settings(), u = NX.auth.user();
    var nav = cfg.nav.filter(function (n) { return !n.perm || NX.auth.can(n.perm); }).map(function (n) {
      var count = n.count ? n.count() : 0;
      return '<a href="#' + n.route + '"' + (n.match.indexOf(route) >= 0 ? ' aria-current="page"' : '') + '>' + UI.icon(n.icon) + '<span>' + esc(n.label) + '</span>' + (count ? '<span class="nx-count">' + count + '</span>' : '') + '</a>';
    }).join('');
    return '<div class="nx-shell"><aside class="nx-side"><div class="nx-brand">' + App.logoHtml(s) + '<div><div class="nx-brand-name">' + esc(s.nome) + '</div><div class="nx-brand-sub">' + esc(cfg.nomeCurto) + '</div></div></div>' +
      '<nav class="nx-nav" aria-label="Principal">' + nav + '</nav>' +
      '<div class="nx-side-foot"><div class="nx-user"><span class="nx-avatar">' + esc(U.initials(u.nome)) + '</span><span><b>' + esc(u.nome) + '</b>' + (u.papel === 'admin' ? 'Administração' : 'Vendas') + '</span></div>' +
      '<button type="button" data-shell="sair">' + UI.icon('sair') + 'Terminar sessão</button><div class="nx-powered">' + esc(cfg.nome) + ' · Noveraxis Tech</div></div></aside>' +
      '<div class="nx-main"><header class="nx-top"><button class="nx-btn is-ghost nx-menu-btn" type="button" data-shell="menu" aria-label="Abrir menu">' + UI.icon('menu') + '</button><h1>' + esc(title) + '</h1><a class="nx-demo-pill" href="#demo" data-tip="Dados fictícios. Clique para ver o que é demonstração e o que está pronto para produção.">Demonstração</a></header>' +
      '<main class="nx-page" id="nx-view"></main></div></div>';
  }
  function render(keepScroll) {
    if (!NX.auth.session()) return renderLogin();
    var h = parseHash(), def = cfg.routes[h.name];
    if (!def || (def.perm && !NX.auth.can(def.perm))) { location.hash = cfg.home; if (h.name === cfg.home) return; return; }
    var y = keepScroll ? window.scrollY : 0;
    var out = def.render(h.id);
    if (!out) { location.hash = def.fallback || cfg.home; return; }
    rootEl.innerHTML = shellHtml(h.name, out.title);
    var view = rootEl.querySelector('#nx-view');
    view.innerHTML = out.html;
    current = { def: def, id: h.id, actions: out.actions || {} };
    if (out.mount) out.mount(view);
    window.scrollTo(0, y);
  }
  function boot() { openStore(); if (!location.hash) location.hash = cfg.home; render(); }

  document.addEventListener('click', function (e) {
    if (!rootEl) return;
    var sh = e.target.closest('[data-shell]');
    if (sh) {
      if (sh.dataset.shell === 'menu') rootEl.querySelector('.nx-shell').classList.toggle('is-open');
      if (sh.dataset.shell === 'sair') { NX.auth.logout(); history.replaceState(null, '', location.pathname + location.search); render(); }
      return;
    }
    var shell = rootEl.querySelector('.nx-shell.is-open');
    if (shell && !e.target.closest('.nx-side')) { shell.classList.remove('is-open'); return; }
    var act = e.target.closest('[data-act]');
    if (act && current && current.actions[act.dataset.act]) { e.preventDefault(); current.actions[act.dataset.act](act.dataset.id, act); return; }
    var row = e.target.closest('[data-href]');
    if (row && !e.target.closest('a, button, select, input')) App.go(row.dataset.href);
  });
  window.addEventListener('hashchange', function () { if (rootEl) render(); });

  App.start = function (config) {
    cfg = App.config = config; rootEl = document.getElementById('nx-root');
    document.title = cfg.nome;
    NX.auth.init(cfg);
    if (NX.auth.session()) boot(); else renderLogin();
  };
})();
