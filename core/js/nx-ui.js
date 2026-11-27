/* Noveraxis UI — componentes reutilizáveis: ícones, badges, modal, formulários, toasts, gráficos. */
(function () {
  'use strict';
  var NX = window.NX, U = NX.util, esc = U.esc;
  var UI = NX.ui = {};

  var ICONS = {
    painel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    carro: '<path d="M3 16v-3.2a2 2 0 0 1 1.1-1.8L6 10l1.6-3.6A2.4 2.4 0 0 1 9.8 5h4.4a2.4 2.4 0 0 1 2.2 1.4L18 10l1.9 1a2 2 0 0 1 1.1 1.8V16"/><path d="M3 16h18M6 10h12"/><circle cx="7.5" cy="16.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/>',
    leads: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
    vendas: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    clientes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
    definicoes: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    sair: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
    alerta: '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4.5M12 17v.5"/>',
    imprimir: '<path d="M7 8V3h10v5M7 17H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-3"/><rect x="7" y="14" width="10" height="7"/>',
    voltar: '<path d="M15 5l-7 7 7 7"/>',
    fechar: '<path d="M6 6l12 12M18 6 6 18"/>',
    relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'
  };
  UI.icon = function (n) { return '<svg class="nx-ico" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || '') + '</svg>'; };
  UI.badge = function (text, tone) { return '<span class="nx-badge ' + (tone || '') + '">' + esc(text) + '</span>'; };
  UI.kpi = function (label, value, sub) { return '<div class="nx-card nx-kpi"><span class="nx-kpi-label">' + esc(label) + '</span><span class="nx-kpi-value">' + value + '</span><span class="nx-kpi-sub">' + (sub || '&nbsp;') + '</span></div>'; };
  UI.empty = function (text) { return '<div class="nx-empty">' + esc(text) + '</div>'; };

  /* Miniatura de viatura (ilustração genérica; em produção, fotografias reais) */
  var TINTS = { Branco: '#E8ECF1', Preto: '#2B323D', Cinzento: '#8A94A3', Prata: '#C3CAD4', Azul: '#2F5F9E', Vermelho: '#B5342B', Verde: '#3F6E57' };
  UI.carThumb = function (cor, lg) {
    var c = TINTS[cor] || '#8A94A3';
    return '<span class="nx-thumb' + (lg ? ' lg' : '') + '"><svg viewBox="0 0 120 50" aria-hidden="true"><path d="M6 36c0-7 3-9 12-11l12-12c3-3 6-4 11-4h24c6 0 9 1 13 5l11 10c12 1 19 3 22 7 2 3 2 6 1 8H6z" fill="' + c + '" stroke="#55606F" stroke-width="1.2"/><path d="M35 23l9-9h17v9zM66 14h12c3 0 5 1 7 3l6 6H66z" fill="#F7F9FB" fill-opacity=".85" stroke="#55606F" stroke-width="1"/><circle cx="30" cy="39" r="8" fill="#1B222C"/><circle cx="30" cy="39" r="3.4" fill="#C9D0DA"/><circle cx="92" cy="39" r="8" fill="#1B222C"/><circle cx="92" cy="39" r="3.4" fill="#C9D0DA"/></svg></span>';
  };

  /* Toast */
  UI.toast = function (msg) {
    var box = document.querySelector('.nx-toasts');
    if (!box) { box = document.createElement('div'); box.className = 'nx-toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    var t = document.createElement('div'); t.className = 'nx-toast'; t.textContent = msg; box.appendChild(t);
    setTimeout(function () { t.remove(); }, 3200);
  };

  /* Modal genérico. opts: {title, body(html), actions:[{label, kind, onClick(modalEl) -> false para manter aberto}]} */
  UI.modal = function (opts) {
    var ov = document.createElement('div'); ov.className = 'nx-overlay';
    ov.innerHTML = '<div class="nx-modal" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '"><div class="nx-modal-head"><h2>' + esc(opts.title) + '</h2><button class="nx-btn is-ghost" data-close aria-label="Fechar">' + UI.icon('fechar') + '</button></div><div class="nx-modal-body">' + opts.body + '</div><div class="nx-modal-foot"></div></div>';
    var foot = ov.querySelector('.nx-modal-foot');
    function close() { ov.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    (opts.actions || []).forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'nx-btn ' + (a.kind ? 'is-' + a.kind : ''); b.textContent = a.label;
      b.addEventListener('click', function () { if (!a.onClick || a.onClick(ov) !== false) close(); });
      foot.appendChild(b);
    });
    ov.addEventListener('mousedown', function (e) { if (e.target === ov || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(ov);
    var first = ov.querySelector('input, select, textarea'); if (first) first.focus();
    return { el: ov, close: close };
  };
  UI.confirm = function (title, text, okLabel, onOk, danger) {
    UI.modal({ title: title, body: '<p>' + esc(text) + '</p>', actions: [{ label: 'Cancelar' }, { label: okLabel, kind: danger ? 'danger' : 'primary', onClick: onOk }] });
  };

  /* Formulários declarativos. fields: [{name, label, type, options, required, half, hint, min, step, placeholder}] */
  UI.fieldsHtml = function (fields, values) {
    values = values || {};
    return '<form class="nx-form" novalidate>' + fields.map(function (f) {
      var v = values[f.name] == null ? (f.value == null ? '' : f.value) : values[f.name], id = 'f-' + f.name, req = f.required ? ' required' : '', ctl;
      if (f.type === 'select') ctl = '<select class="nx-select" id="' + id + '" name="' + f.name + '"' + req + '>' + f.options.map(function (o) { var val = Array.isArray(o) ? o[0] : o, lab = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(lab) + '</option>'; }).join('') + '</select>';
      else if (f.type === 'textarea') ctl = '<textarea class="nx-textarea" rows="3" id="' + id + '" name="' + f.name + '"' + req + '>' + esc(v) + '</textarea>';
      else if (f.type === 'checkbox') return '<div class="nx-field nx-check"><input type="checkbox" id="' + id + '" name="' + f.name + '"' + (v ? ' checked' : '') + '><label for="' + id + '">' + esc(f.label) + '</label></div>';
      else ctl = '<input class="nx-input" type="' + (f.type || 'text') + '" id="' + id + '" name="' + f.name + '" value="' + esc(v) + '"' + req + (f.min != null ? ' min="' + f.min + '"' : '') + (f.step ? ' step="' + f.step + '"' : '') + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') + '>';
      return '<div class="nx-field' + (f.half ? ' half' : '') + '"><label for="' + id + '">' + esc(f.label) + (f.required ? ' *' : '') + '</label>' + ctl + (f.hint ? '<span class="hint">' + esc(f.hint) + '</span>' : '') + '</div>';
    }).join('') + '</form>';
  };
  UI.readForm = function (form, fields) {
    var out = {};
    fields.forEach(function (f) {
      var el = form.elements[f.name]; if (!el) return;
      out[f.name] = f.type === 'checkbox' ? el.checked : f.type === 'number' ? (el.value === '' ? null : Number(el.value)) : el.value.trim();
    });
    return out;
  };
  UI.formModal = function (opts) { // {title, fields, values, submitLabel, onSubmit(values), intro}
    return UI.modal({
      title: opts.title, body: (opts.intro ? '<p class="nx-muted nx-small" style="margin-bottom:12px">' + esc(opts.intro) + '</p>' : '') + UI.fieldsHtml(opts.fields, opts.values),
      actions: [{ label: 'Cancelar' }, {
        label: opts.submitLabel || 'Guardar', kind: 'primary', onClick: function (ov) {
          var form = ov.querySelector('form'); if (!form.checkValidity()) { form.reportValidity(); return false; }
          return opts.onSubmit(UI.readForm(form, opts.fields));
        }
      }]
    });
  };

  /* Gráfico de barras (série única). data: [{label, value, tip}] */
  UI.barChart = function (data, fmt) {
    var W = 640, H = 230, L = 58, R = 10, T = 22, B = 28, max = Math.max.apply(null, data.map(function (d) { return d.value; }).concat([1]));
    var pow = Math.pow(10, Math.floor(Math.log10(max))), nice = [1, 2, 2.5, 5, 10].map(function (m) { return m * pow; }).find(function (n) { return n >= max; });
    var ph = H - T - B, pw = W - L - R, step = pw / data.length, bw = Math.min(46, step * .55), s = '';
    for (var i = 0; i <= 4; i++) { var y = T + ph - ph * i / 4; s += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (L - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + fmt(nice * i / 4) + '</text>'; }
    data.forEach(function (d, i) {
      var h = Math.max(d.value > 0 ? 2 : 0, ph * d.value / nice), x = L + step * i + (step - bw) / 2, y = T + ph - h, r = Math.min(4, h);
      s += '<g class="b" data-tip="' + esc(d.tip || (d.label + ': ' + fmt(d.value))) + '"><rect class="hit" x="' + (L + step * i) + '" y="' + T + '" width="' + step + '" height="' + ph + '"/>' +
        '<path class="bar' + (i === data.length - 1 ? '' : ' dim') + '" d="M' + x + ' ' + (y + h) + 'V' + (y + r) + 'q0-' + r + ' ' + r + '-' + r + 'h' + (bw - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + (y + h) + 'z"/>' +
        '<text class="v" x="' + (x + bw / 2) + '" y="' + (y - 6) + '" text-anchor="middle">' + fmt(d.value) + '</text><text x="' + (x + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(d.label) + '</text></g>';
    });
    return '<svg class="nx-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img">' + s + '</svg>';
  };

  /* Tooltip global para qualquer elemento com data-tip */
  var tip;
  document.addEventListener('mousemove', function (e) {
    var t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) { if (tip) tip.hidden = true; return; }
    if (!tip) { tip = document.createElement('div'); tip.className = 'nx-tip'; document.body.appendChild(tip); }
    tip.textContent = t.getAttribute('data-tip'); tip.hidden = false;
    var x = Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 8), y = e.clientY + 16;
    if (y + tip.offsetHeight > window.innerHeight - 8) y = e.clientY - tip.offsetHeight - 10;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  });
})();
