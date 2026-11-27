/* Noveraxis core — utilitários, camada de dados com isolamento por empresa (tenant) e autenticação.
   Sem dependências. Partilhado por todos os produtos Noveraxis. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var NX = root.NX = root.NX || {};

  /* ---------- Utilitários ---------- */
  var U = NX.util = {};
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  U.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); };
  var eur0 = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
  var num0 = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 0, useGrouping: 'always' });
  U.eur = function (n) { return eur0.format(Math.round(n || 0)); };
  U.num = function (n) { return num0.format(n || 0); };
  U.pct = function (n) { return (isFinite(n) ? n * 100 : 0).toFixed(1).replace('.', ',') + ' %'; };
  U.iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  U.parse = function (iso) { var p = String(iso).split('-'); return new Date(+p[0], +p[1] - 1, +p[2] || 1); };
  U.today = function () { return U.iso(new Date()); };
  U.addDays = function (iso, n) { var d = U.parse(iso); d.setDate(d.getDate() + n); return U.iso(d); };
  U.addMonths = function (iso, n) { var d = U.parse(iso); var day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return U.iso(d); };
  U.days = function (a, b) { return Math.round((U.parse(b) - U.parse(a)) / 864e5); };
  U.fmtDate = function (iso) { if (!iso) return '—'; var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
  U.monthKey = function (iso) { return iso.slice(0, 7); };
  var MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  U.monthLabel = function (key) { return MES[+key.slice(5, 7) - 1] + ' ' + key.slice(2, 4); };
  U.sum = function (arr, f) { return arr.reduce(function (t, x) { return t + (f ? f(x) : x); }, 0); };
  U.initials = function (name) { return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); };
  U.rng = function (seedStr) { // PRNG determinístico (mulberry32) para dados de demonstração reprodutíveis
    var h = 1779033703; for (var i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    var a = h >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };

  /* ---------- Adaptador de persistência ----------
     Interface: load(key) -> objeto|null, save(key, obj), remove(key).
     Demo: localStorage do browser (com recurso a memória se indisponível).
     Produção: substituir por adaptador de API/Supabase — ver docs/TECNICA.md. */
  var mem = {};
  var LocalAdapter = {
    load: function (k) { try { var v = root.localStorage.getItem(k); if (v) return JSON.parse(v); } catch (e) { /* armazenamento indisponível */ } return mem[k] ? JSON.parse(mem[k]) : null; },
    save: function (k, o) { var s = JSON.stringify(o); mem[k] = s; try { root.localStorage.setItem(k, s); } catch (e) { /* mantém em memória */ } },
    remove: function (k) { delete mem[k]; try { root.localStorage.removeItem(k); } catch (e) { /* ignora */ } }
  };

  /* ---------- Store com isolamento por tenant ----------
     O tenant é fixado em open() a partir da sessão autenticada; nenhuma chamada posterior
     aceita tenant vindo da interface. Todos os registos levam tenantId (espelha a RLS em produção). */
  NX.store = (function () {
    var ctx = null, adapter = LocalAdapter;
    function key() { return 'nx:' + ctx.product + ':' + ctx.tenantId + ':db'; }
    function persist() { adapter.save(key(), ctx.db); }
    function coll(name) { if (!ctx) throw new Error('Store fechada: sessão inexistente.'); return ctx.db.data[name] || (ctx.db.data[name] = []); }
    function clone(o) { return JSON.parse(JSON.stringify(o)); }
    function seedNow() {
      var data = ctx.seed(ctx.tenantId), stamped = {};
      Object.keys(data).forEach(function (c) {
        stamped[c] = Array.isArray(data[c]) ? data[c].map(function (r) { r.tenantId = ctx.tenantId; return r; }) : data[c];
      });
      ctx.db = { version: ctx.version, seededAt: U.today(), seq: 1000, data: stamped };
      persist();
    }
    return {
      setAdapter: function (a) { adapter = a; },
      open: function (o) { // {product, tenantId, version, seed(tenantId), maxAgeDays}
        ctx = { product: o.product, tenantId: o.tenantId, version: o.version, seed: o.seed };
        var db = adapter.load(key());
        var stale = db && U.days(db.seededAt, U.today()) > (o.maxAgeDays || 7);
        if (!db || db.version !== o.version || stale) seedNow(); else ctx.db = db;
      },
      close: function () { ctx = null; },
      peekSettings: function (product, tenantId) { var db = adapter.load('nx:' + product + ':' + tenantId + ':db'); return db && db.data && db.data.settings || null; },
      isOpen: function () { return !!ctx; },
      tenantId: function () { return ctx && ctx.tenantId; },
      reset: function () { seedNow(); },
      list: function (c) { return clone(coll(c).filter(function (r) { return r.tenantId === ctx.tenantId; })); },
      get: function (c, id) { var r = coll(c).find(function (x) { return x.id === id && x.tenantId === ctx.tenantId; }); return r ? clone(r) : null; },
      insert: function (c, rec) { var r = clone(rec); r.id = r.id || (c[0] + (++ctx.db.seq)); r.tenantId = ctx.tenantId; r.criadoEm = r.criadoEm || U.today(); coll(c).push(r); persist(); return clone(r); },
      update: function (c, id, patch) { var r = coll(c).find(function (x) { return x.id === id && x.tenantId === ctx.tenantId; }); if (!r) return null; Object.assign(r, clone(patch), { id: id, tenantId: ctx.tenantId }); persist(); return clone(r); },
      remove: function (c, id) { var a = coll(c), i = a.findIndex(function (x) { return x.id === id && x.tenantId === ctx.tenantId; }); if (i >= 0) { a.splice(i, 1); persist(); } },
      settings: function (patch) { var s = ctx.db.data.settings || (ctx.db.data.settings = {}); if (patch) { Object.assign(s, patch); persist(); } return clone(s); },
      global: {
        get: function (k) { return adapter.load('nx:g:' + k); },
        set: function (k, v) { if (v == null) adapter.remove('nx:g:' + k); else adapter.save('nx:g:' + k, v); }
      }
    };
  })();

  /* ---------- Autenticação ----------
     Demo: escolha de perfil sem palavra-passe. Produção: trocar NX.auth.provider por um
     fornecedor real (ex.: Supabase Auth) que devolva {tenantId, userId, papel} assinados no servidor. */
  var PERMS = {
    admin: ['*'],
    vendedor: ['viaturas', 'leads', 'vendas', 'clientes']
  };
  NX.auth = (function () {
    var cfg = null, sess = null;
    return {
      init: function (config) { cfg = config; sess = NX.store.global.get(cfg.product + ':sessao'); if (sess && !this.user()) sess = null; return sess; },
      login: function (tenantId, userId) { sess = { tenantId: tenantId, userId: userId, desde: new Date().toISOString() }; NX.store.global.set(cfg.product + ':sessao', sess); return sess; },
      logout: function () { sess = null; NX.store.global.set(cfg.product + ':sessao', null); NX.store.close(); },
      session: function () { return sess; },
      tenant: function () { return sess && cfg.tenants.find(function (t) { return t.id === sess.tenantId; }); },
      user: function () { var t = this.tenant(); return t && t.users.find(function (u) { return u.id === sess.userId; }); },
      can: function (perm) { var u = this.user(); if (!u) return false; var p = PERMS[u.papel] || []; return p.indexOf('*') >= 0 || p.indexOf(perm) >= 0; }
    };
  })();
})();
