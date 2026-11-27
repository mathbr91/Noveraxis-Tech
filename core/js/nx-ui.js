/* Noveraxis UI — componentes reutilizáveis: ícones, ilustração de viaturas, KPI, gráficos, modal, formulários, toasts. */
(function () {
  'use strict';
  var NX = window.NX, U = NX.util, esc = U.esc;
  var UI = NX.ui = {};

  var ICONS = {
    painel: '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>',
    carro: '<path d="M3 16v-3.2a2 2 0 0 1 1.1-1.8L6 10l1.6-3.6A2.4 2.4 0 0 1 9.8 5h4.4a2.4 2.4 0 0 1 2.2 1.4L18 10l1.9 1a2 2 0 0 1 1.1 1.8V16"/><path d="M3 16h18M6 10h12"/><circle cx="7.5" cy="16.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/>',
    leads: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
    vendas: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    clientes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
    definicoes: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    mais: '<path d="M12 5v14M5 12h14"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    sair: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
    alerta: '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4.5M12 17v.5"/>',
    imprimir: '<path d="M7 8V3h10v5M7 17H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-3"/><rect x="7" y="14" width="10" height="7"/>',
    voltar: '<path d="M15 5l-7 7 7 7"/>', seta: '<path d="M5 12h14M13 6l6 6-6 6"/>', fechar: '<path d="M6 6l12 12M18 6 6 18"/>',
    relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    procurar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
    lua: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    sino: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    paleta: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2 0-1.5-1-2-1-3s1-2 2.500-2H18a3 3 0 0 0 3-3c0-4.500-4-8-9-8z"/><circle cx="7.5" cy="12" r="1"/><circle cx="9.500" cy="7.500" r="1"/><circle cx="14.500" cy="7" r="1"/>',
    certo: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
    euro: '<path d="M18 6.500A7 7 0 1 0 18 17.500M4 10.500h9M4 13.500h9"/>',
    tendencia: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    cofre: '<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M3 10h18M7 15h4"/>',
    calendario: '<rect x="3" y="5" width="18" height="16" rx="2.500"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    velocimetro: '<path d="M4 18a9 9 0 1 1 16 0"/><path d="M12 14l4-5"/><circle cx="12" cy="14" r="1.500"/>',
    combustivel: '<path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M4 21h12M5 11h10"/><path d="M15 8l3 3v6a1.500 1.500 0 0 0 3 0V9l-3-3"/>',
    caixa: '<circle cx="6" cy="6" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><path d="M6 8v8M12 8v8M18 8v4H6"/>',
    gota: '<path d="M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z"/>',
    raio: '<path d="M13 2 5 13.500h6L10 22l9-12.500h-6.500z"/>',
    etiqueta: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.500" cy="8.500" r="1.200"/>',
    telefone: '<path d="M5 3h4l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    grelha: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
    lista: '<path d="M8 6h13M8 12h13M8 18h13M3.500 6h.500M3.500 12h.500M3.500 18h.500"/>',
    escudo: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    calculadora: '<rect x="5" y="3" width="14" height="18" rx="2.500"/><path d="M8 7h8M8 12h.500M12 12h.500M16 12h.500M8 16h.500M12 16h.500M16 16h.500"/>'
  };
  UI.icon = function (n) { return '<svg class="nx-ico" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || '') + '</svg>'; };
  UI.badge = function (text, tone) { return '<span class="nx-badge ' + (tone || '') + '">' + esc(text) + '</span>'; };
  UI.tag = function (icon, text) { return '<span class="nx-tag">' + (icon ? UI.icon(icon) : '') + esc(text) + '</span>'; };
  UI.empty = function (text) { return '<div class="nx-empty">' + esc(text) + '</div>'; };
  var AV = ['#3B6FD4', '#0E8F7A', '#B4562B', '#7A55C7', '#C23E6B', '#4E6A8A', '#2D7F3E'];
  UI.avatar = function (name, size) { var h = 0, s = String(name || '?'); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return '<span class="nx-avatar ' + (size || '') + '" style="--av:' + AV[h % AV.length] + '">' + esc(U.initials(s)) + '</span>'; };

  /* ---------- Ilustração de viatura por carroçaria e cor (sem marcas; em produção: fotografias reais) ---------- */
  var TINTS = { Branco: '#F1F3F6', Preto: '#262B33', Cinzento: '#7D8794', Prata: '#C5CBD4', Azul: '#2C5EA8', Vermelho: '#B8322A', Verde: '#3E6B57' };
  var SHAPES = {
    hatch: { top: 'M24 112C20 112 18 108 18 102L18 84C18 76 20 70 26 66L58 40C66 33 76 30 88 30L172 30C184 30 194 33 204 40L238 63C262 65 284 70 296 78C302 82 304 88 304 96L304 104C304 109 301 112 296 112', glass: 'M64 62L84 41C88 37 92 36 97 36L170 36C180 36 188 38 196 43L224 62Z', pillars: [142], roof: 36, belt: 63, rear: 18, r: 20 },
    suv: { top: 'M22 112C18 112 16 108 16 102L16 74C16 66 18 60 23 55L44 31C50 24 60 21 72 21L178 21C190 21 200 24 210 32L242 58C266 60 288 66 298 75C304 80 306 86 306 94L306 104C306 109 303 112 298 112', glass: 'M50 56L66 33C69 29 74 27 80 27L176 27C186 27 194 29 202 35L230 56Z', pillars: [98, 148], roof: 27, belt: 57, rear: 16, r: 22, rails: true },
    sedan: { top: 'M20 112C16 112 14 108 14 102L14 84C14 76 17 70 24 68L62 64L92 40C99 34 108 32 118 32L178 32C190 32 200 35 210 42L240 64C264 66 286 71 298 79C304 83 306 89 306 96L306 104C306 109 303 112 298 112', glass: 'M72 63L98 43C102 39 107 38 113 38L176 38C186 38 194 40 202 45L226 63Z', pillars: [150], roof: 38, belt: 64, rear: 14, r: 20 },
    carrinha: { top: 'M22 112C18 112 16 108 16 102L16 80C16 72 18 66 22 62L40 38C45 32 54 30 64 30L176 30C188 30 198 33 208 40L240 63C264 65 286 70 298 78C304 82 306 88 306 96L306 104C306 109 303 112 298 112', glass: 'M46 62L58 41C60 37 64 36 70 36L174 36C184 36 192 38 200 43L226 62Z', pillars: [104, 152], roof: 36, belt: 63, rear: 16, r: 20, rails: true }
  };
  function shade(hex, t) { var n = parseInt(hex.slice(1), 16), to = t > 0 ? 255 : 0, a = Math.abs(t); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(function (c) { return Math.round(c + (to - c) * a).toString(16).padStart(2, '0'); }).join(''); }
  var uid = 0;
  UI.carSvg = function (tipo, cor) {
    var s = SHAPES[tipo] || SHAPES.hatch, c = TINTS[cor] || (/^#/.test(cor || '') ? cor : '#7D8794'), id = 'c' + (++uid), fx = 246, rx = 80, cy = 104, ar = s.r + 5, dx = Math.sqrt(ar * ar - 64).toFixed(1);
    var body = s.top + 'L' + (fx + +dx) + ' 112A' + ar + ' ' + ar + ' 0 1 0 ' + (fx - dx) + ' 112L' + (rx + +dx) + ' 112A' + ar + ' ' + ar + ' 0 1 0 ' + (rx - dx) + ' 112Z';
    function wheel(x) { var sp = ''; for (var i = 0; i < 5; i++) { var a = (i * 72 - 90) * Math.PI / 180; sp += '<line x1="' + x + '" y1="' + cy + '" x2="' + (x + Math.cos(a) * (s.r - 8)).toFixed(1) + '" y2="' + (cy + Math.sin(a) * (s.r - 8)).toFixed(1) + '" stroke="#5B6573" stroke-width="3" stroke-linecap="round"/>'; }
      return '<circle cx="' + x + '" cy="' + cy + '" r="' + s.r + '" fill="#12161D"/><circle cx="' + x + '" cy="' + cy + '" r="' + (s.r - 6) + '" fill="url(#' + id + 'r)" stroke="#2A313B" stroke-width="1"/>' + sp + '<circle cx="' + x + '" cy="' + cy + '" r="3.2" fill="#2A313B"/>'; }
    var doors = s.pillars.map(function (x) { return '<rect x="' + (x - 1.7) + '" y="' + (s.roof + 0.5) + '" width="3.4" height="' + (s.belt - s.roof - 0.5) + '" fill="#1E252F"/><path d="M' + x + ' ' + s.belt + 'V107" stroke="#000" stroke-opacity=".26" stroke-width="1" fill="none"/><rect x="' + (x + 7) + '" y="' + (s.belt + 8) + '" width="13" height="2.6" rx="1.3" fill="#000" fill-opacity=".3"/>'; }).join('');
    function arch(x) { return '<path d="M' + (x + +dx) + ' 112A' + ar + ' ' + ar + ' 0 1 0 ' + (x - dx) + ' 112" fill="none" stroke="#000" stroke-opacity=".38" stroke-width="2.4"/>'; }
    return '<svg viewBox="0 0 320 136" aria-hidden="true"><defs>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + shade(c, .3) + '"/><stop offset=".5" stop-color="' + c + '"/><stop offset="1" stop-color="' + shade(c, -.32) + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E4F0FA"/><stop offset="1" stop-color="#7E99B2"/></linearGradient>' +
      '<linearGradient id="' + id + 'r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2F4F7"/><stop offset="1" stop-color="#8E98A6"/></linearGradient>' +
      '<radialGradient id="' + id + 's" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse cx="162" cy="125" rx="150" ry="9" fill="url(#' + id + 's)"/>' +
      (s.rails ? '<path d="M' + (s.rear + 56) + ' ' + (s.roof - 8.5) + 'H182" stroke="#1E252F" stroke-width="2" stroke-linecap="round" fill="none"/>' : '') +
      '<path d="' + body + '" fill="url(#' + id + 'b)" stroke="' + shade(c, -.5) + '" stroke-width="1"/>' +
      '<path d="' + s.glass + '" fill="url(#' + id + 'g)" stroke="#1B222C" stroke-opacity=".45" stroke-width="1"/>' + doors +
      '<path d="M' + (s.rear + 14) + ' ' + (s.belt + 6) + 'C120 ' + (s.belt + 3) + ' 220 ' + (s.belt + 3) + ' 288 ' + (s.belt + 14) + '" stroke="#fff" stroke-opacity=".38" stroke-width="1.6" fill="none"/>' +
      '<path d="M214 ' + s.belt + 'C217 78 217 96 214 107" stroke="#000" stroke-opacity=".28" stroke-width="1" fill="none"/>' +
      '<ellipse cx="219" cy="' + (s.belt - 2) + '" rx="6.500" ry="4" fill="' + shade(c, -.4) + '"/>' +
      '<rect x="' + (rx + +dx) + '" y="105" width="' + (fx - rx - 2 * dx) + '" height="7" fill="#000" fill-opacity=".24"/>' +
      '<path d="M280 ' + (s.belt + 13) + 'Q295 ' + (s.belt + 14) + ' 303 ' + (s.belt + 21) + 'L303 ' + (s.belt + 25) + 'Q291 ' + (s.belt + 25) + ' 279 ' + (s.belt + 20) + 'Z" fill="#FFF6D6" stroke="#000" stroke-opacity=".3" stroke-width=".8"/>' +
      '<rect x="' + s.rear + '" y="' + (s.belt + 16) + '" width="7" height="11" rx="2.500" fill="#E2382E"/>' +
      '<rect x="290" y="99" width="15" height="6" rx="2.5" fill="#000" fill-opacity=".3"/><rect x="' + (s.rear - 1) + '" y="99" width="12" height="6" rx="2.5" fill="#000" fill-opacity=".3"/>' + arch(rx) + arch(fx) + wheel(rx) + wheel(fx) + '</svg>';
  };
  UI.carStage = function (v, cls, extra) { return '<div class="nx-stage ' + (cls || '') + (v.foto ? ' has-foto' : '') + '">' + (extra || '') + (v.foto ? '<img src="' + esc(v.foto) + '" alt="">' : UI.carSvg(v.tipo, v.cor)) + '</div>'; };
  /* Reduz uma fotografia no browser (máx. 960 px, JPEG) para caber no armazenamento local da demo */
  UI.readPhoto = function (file, cb) { var rd = new FileReader(); rd.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 960 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); cb(cv.toDataURL('image/jpeg', 0.82)); }; im.src = rd.result; }; rd.readAsDataURL(file); };

  /* ---------- KPI, sparkline ---------- */
  UI.spark = function (vals) {
    if (!vals || vals.length < 2) return '';
    var W = 92, H = 30, max = Math.max.apply(null, vals), min = Math.min.apply(null, vals), sp = max - min || 1;
    var pts = vals.map(function (v, i) { return [(4 + i * (W - 8) / (vals.length - 1)).toFixed(1), (H - 5 - (v - min) / sp * (H - 10)).toFixed(1)]; });
    var d = 'M' + pts.map(function (p) { return p.join(' '); }).join('L'), last = pts[pts.length - 1];
    return '<svg class="nx-spark" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><path class="a" d="' + d + 'L' + last[0] + ' ' + H + 'L4 ' + H + 'Z"/><path class="l" d="' + d + '"/><circle cx="' + last[0] + '" cy="' + last[1] + '" r="3.2"/></svg>';
  };
  /* o: {icon, tone, label, value (texto), count (número a animar), fmt ('eur'|'num'), suffix, sub (html), trend:{dir,text}, spark:[...]} */
  UI.kpi = function (o) {
    return '<div class="nx-card nx-kpi"><div class="nx-kpi-top"><span class="nx-chipico ' + (o.tone || '') + '">' + UI.icon(o.icon) + '</span>' + (o.trend ? '<span class="nx-trend ' + o.trend.dir + '">' + esc(o.trend.text) + '</span>' : '') + '</div>' +
      '<span class="nx-kpi-label">' + esc(o.label) + '</span><span class="nx-kpi-value"' + (o.count != null ? ' data-count="' + o.count + '" data-fmt="' + (o.fmt || 'num') + '" data-suffix="' + esc(o.suffix || '') + '"' : '') + '>' + esc(o.value) + '</span>' +
      '<div class="nx-kpi-foot"><span class="nx-kpi-sub">' + (o.sub || '') + '</span>' + UI.spark(o.spark) + '</div></div>';
  };
  UI.countUp = function (rootEl) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    Array.prototype.forEach.call(rootEl.querySelectorAll('[data-count]'), function (el) {
      var to = +el.dataset.count, fmt = el.dataset.fmt === 'eur' ? U.eur : U.num, suf = el.dataset.suffix || '', t0 = performance.now();
      (function tick(t) { var k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * e) + suf; if (k < 1) requestAnimationFrame(tick); })(t0);
    });
  };

  /* ---------- Gráficos ---------- */
  UI.barChart = function (data, fmt) { // série única: [{label, value, tip}]
    var W = 680, H = 250, L = 56, R = 8, T = 26, B = 30, max = Math.max.apply(null, data.map(function (d) { return d.value; }).concat([1]));
    var pow = Math.pow(10, Math.floor(Math.log10(max))), nice = [1, 2, 2.5, 5, 10].map(function (m) { return m * pow; }).find(function (n) { return n >= max; });
    var ph = H - T - B, pw = W - L - R, step = pw / data.length, bw = Math.min(52, step * .5), id = 'g' + (++uid);
    var s = '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--brand-lift)"/><stop offset="1" style="stop-color:var(--brand)"/></linearGradient><linearGradient id="' + id + 'd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--brand);stop-opacity:.42"/><stop offset="1" style="stop-color:var(--brand);stop-opacity:.24"/></linearGradient></defs>';
    for (var i = 0; i <= 4; i++) { var y = T + ph - ph * i / 4; s += '<line class="grid' + (i ? '' : ' base') + '" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (L - 10) + '" y="' + (y + 4) + '" text-anchor="end">' + fmt(nice * i / 4) + '</text>'; }
    data.forEach(function (d, i) {
      var h = Math.max(d.value > 0 ? 3 : 0, ph * d.value / nice), x = L + step * i + (step - bw) / 2, y = T + ph - h, r = Math.min(7, h), last = i === data.length - 1;
      s += '<g class="b" data-tip="' + esc(d.tip || (d.label + ': ' + fmt(d.value))) + '"><rect class="hit" x="' + (L + step * i + 4) + '" y="' + T + '" width="' + (step - 8) + '" height="' + ph + '" rx="8"/>' +
        '<path class="bar" style="animation-delay:' + (i * 50) + 'ms" fill="url(#' + id + (last ? '' : 'd') + ')" d="M' + x + ' ' + (y + h) + 'V' + (y + r) + 'q0-' + r + ' ' + r + '-' + r + 'h' + (bw - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + (y + h) + 'z"/>' +
        '<text class="v" x="' + (x + bw / 2) + '" y="' + (y - 8) + '" text-anchor="middle">' + fmt(d.value) + '</text><text x="' + (x + bw / 2) + '" y="' + (H - 9) + '" text-anchor="middle">' + esc(d.label) + '</text></g>';
    });
    return '<svg class="nx-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img">' + s + '</svg>';
  };
  UI.donut = function (segs, big, sub) { // segs: [{label, value, color(css)}]
    var total = U.sum(segs, function (x) { return x.value; }) || 1, R = 62, C = 2 * Math.PI * R, off = 0, arcs = '';
    segs.forEach(function (x) { if (!x.value) return; var len = x.value / total * C, gap = segs.length > 1 ? 4 : 0;
      arcs += '<circle cx="84" cy="84" r="' + R + '" fill="none" stroke="' + x.color + '" stroke-width="20" stroke-dasharray="' + Math.max(0, len - gap).toFixed(2) + ' ' + (C - len + gap).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '" transform="rotate(-90 84 84)" data-tip="' + esc(x.label + ': ' + x.value) + '"/>'; off += len; });
    return '<div class="nx-donut"><svg viewBox="0 0 168 168" role="img"><circle cx="84" cy="84" r="' + R + '" fill="none" stroke="var(--surface-2)" stroke-width="20"/>' + arcs + '<text class="big" x="84" y="88" text-anchor="middle">' + esc(big) + '</text><text class="sub" x="84" y="107" text-anchor="middle">' + esc(sub) + '</text></svg>' +
      '<div class="nx-donut-legend">' + segs.map(function (x) { return '<div><i style="background:' + x.color + '"></i><span>' + esc(x.label) + '</span><b>' + x.value + '</b></div>'; }).join('') + '</div></div>';
  };
  UI.progress = function (pct, color) { return '<div class="nx-track"><div class="nx-fill" style="width:' + Math.max(0, Math.min(100, pct)) + '%' + (color ? ';background:' + color : '') + '"></div></div>'; };

  /* ---------- Toast, modal, formulários ---------- */
  UI.toast = function (msg) {
    var box = document.querySelector('.nx-toasts');
    if (!box) { box = document.createElement('div'); box.className = 'nx-toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    var t = document.createElement('div'); t.className = 'nx-toast'; t.innerHTML = UI.icon('certo') + '<span>' + esc(msg) + '</span>'; box.appendChild(t);
    setTimeout(function () { t.remove(); }, 3200);
  };
  UI.modal = function (opts) { // {title, body(html), actions:[{label, kind, onClick(modalEl) -> false mantém aberto}]}
    var ov = document.createElement('div'); ov.className = 'nx-overlay';
    ov.innerHTML = '<div class="nx-modal" role="dialog" aria-modal="true" aria-label="' + esc(opts.title) + '"><div class="nx-modal-head"><h2>' + esc(opts.title) + '</h2><button class="nx-btn is-ghost" data-close aria-label="Fechar">' + UI.icon('fechar') + '</button></div><div class="nx-modal-body">' + opts.body + '</div><div class="nx-modal-foot"></div></div>';
    var foot = ov.querySelector('.nx-modal-foot');
    function close() { ov.remove(); document.removeEventListener('keydown', onKey); if (opts.onClose) opts.onClose(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    (opts.actions || []).forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'nx-btn ' + (a.kind ? 'is-' + a.kind : ''); b.textContent = a.label;
      b.addEventListener('click', function () { if (!a.onClick || a.onClick(ov) !== false) close(); });
      foot.appendChild(b);
    });
    ov.addEventListener('mousedown', function (e) { if (e.target === ov || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(ov);
    var first = ov.querySelector('input:not([type=color]):not([type=file]), select, textarea'); if (first) first.focus();
    return { el: ov, close: close };
  };
  UI.confirm = function (title, text, okLabel, onOk, danger) {
    UI.modal({ title: title, body: '<p>' + esc(text) + '</p>', actions: [{ label: 'Cancelar' }, { label: okLabel, kind: danger ? 'danger' : 'primary', onClick: onOk }] });
  };
  UI.fieldsHtml = function (fields, values) { // fields: [{name, label, type, options, required, half, hint, min, step, placeholder}]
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
    fields.forEach(function (f) { var el = form.elements[f.name]; if (!el) return; out[f.name] = f.type === 'checkbox' ? el.checked : f.type === 'number' ? (el.value === '' ? null : Number(el.value)) : el.value.trim(); });
    return out;
  };
  UI.formModal = function (opts) { // {title, fields, values, submitLabel, onSubmit(values), intro}
    return UI.modal({
      title: opts.title, body: (opts.intro ? '<p class="nx-note" style="margin-bottom:14px">' + esc(opts.intro) + '</p>' : '') + UI.fieldsHtml(opts.fields, opts.values),
      actions: [{ label: 'Cancelar' }, { label: opts.submitLabel || 'Guardar', kind: 'primary', onClick: function (ov) {
        var form = ov.querySelector('form'); if (!form.checkValidity()) { form.reportValidity(); return false; }
        return opts.onSubmit(UI.readForm(form, opts.fields));
      } }]
    });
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
