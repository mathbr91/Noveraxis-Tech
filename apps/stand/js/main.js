/* Noveraxis Stand — configuração do produto e arranque. */
(function () {
  'use strict';
  var NX = window.NX, S = NX.store, L = NX.standLogic;
  NX.app.start({
    product: 'stand', nome: 'Noveraxis Stand', nomeCurto: 'Gestão de stand', descricao: 'Gestão comercial de stands automóveis: stock, margens, leads e vendas num só lugar.',
    dataVersion: 4, alerts: NX.standAlerts, search: NX.standSearch, searchHint: 'Procurar viatura, matrícula ou cliente',
    destaques: [['tendencia', 'Margem real por viatura'], ['leads', 'Leads sem esquecimentos'], ['calculadora', 'Simulador de financiamento'], ['escudo', 'Dados separados por empresa']], home: 'painel', tenants: NX.standTenants, seed: NX.standSeed, routes: NX.standRoutes,
    nav: [
      { grupo: 'Geral', route: 'painel', label: 'Painel', icon: 'painel', match: ['painel'] },
      { grupo: 'Negócio', route: 'viaturas', label: 'Viaturas', icon: 'carro', match: ['viaturas', 'viatura'], count: function () { return S.list('viaturas').filter(L.emStock).length; } },
      { grupo: 'Negócio', route: 'leads', label: 'Leads', icon: 'leads', match: ['leads'], count: function () { return S.list('leads').filter(function (l) { return L.FASES_ATIVAS.indexOf(l.fase) >= 0; }).length; } },
      { grupo: 'Negócio', route: 'vendas', label: 'Vendas', icon: 'vendas', match: ['vendas', 'venda'] },
      { grupo: 'Negócio', route: 'clientes', label: 'Clientes', icon: 'clientes', match: ['clientes'] },
      { grupo: 'Sistema', route: 'definicoes', label: 'Definições', icon: 'definicoes', match: ['definicoes'], perm: 'definicoes' },
      { grupo: 'Sistema', route: 'demo', label: 'Sobre a demo', icon: 'info', match: ['demo'] }
    ]
  });
})();
