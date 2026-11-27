/* Noveraxis Stand — dados de demonstração.
   TUDO FICTÍCIO: empresas, pessoas, contactos (prefixo 900 não atribuído, domínio exemplo.pt)
   e matrículas (geradas aleatoriamente). Datas relativas a "hoje" para a demo parecer sempre atual. */
(function () {
  'use strict';
  var NX = window.NX, U = NX.util;

  NX.standTenants = [
    { id: 'valesereno', branding: { nome: 'Vale Sereno Automóveis', cor: '#0B6E8F', localidade: 'Setúbal', morada: 'Av. das Laranjeiras, 120 · 2900-000 Setúbal', nif: '999 999 990', telefone: '900 100 200', email: 'geral@valesereno.exemplo.pt' },
      users: [{ id: 'u1', nome: 'Helena Vasques', papel: 'admin' }, { id: 'u2', nome: 'Rui Castanho', papel: 'vendedor' }, { id: 'u3', nome: 'Marta Leiria', papel: 'vendedor' }], stock: 15, vendidas: [2, 2, 3, 2, 3, 3] },
    { id: 'atlantica', branding: { nome: 'Atlântica Motors', cor: '#A8431A', localidade: 'Braga', morada: 'Rua do Pinhal, 48 · 4700-000 Braga', nif: '999 999 990', telefone: '900 300 400', email: 'geral@atlanticamotors.exemplo.pt' },
      users: [{ id: 'u1', nome: 'Duarte Seixas', papel: 'admin' }, { id: 'u2', nome: 'Inês Rolão', papel: 'vendedor' }], stock: 8, vendidas: [1, 1, 2, 1, 1, 2] }
  ];

  // marca, modelo, versão, combustível, caixa, idade (anos), PVP de referência
  var CAT = [
    ['Renault', 'Clio', '1.5 dCi Intens', 'Diesel', 'Manual', 6, 14900], ['Peugeot', '208', '1.2 PureTech Allure', 'Gasolina', 'Manual', 5, 15900],
    ['Peugeot', '2008', '1.5 BlueHDi GT Line', 'Diesel', 'Automática', 4, 22900], ['Volkswagen', 'Golf', '1.6 TDI Confortline', 'Diesel', 'Manual', 7, 17500],
    ['Seat', 'Leon', '1.0 TSI Style', 'Gasolina', 'Manual', 5, 16900], ['BMW', 'Série 1', '116d Line Sport', 'Diesel', 'Automática', 6, 21900],
    ['Mercedes-Benz', 'Classe A', '180 d AMG Line', 'Diesel', 'Automática', 5, 27900], ['Nissan', 'Qashqai', '1.5 dCi N-Connecta', 'Diesel', 'Manual', 7, 18900],
    ['Toyota', 'Yaris', '1.5 Hybrid Comfort', 'Híbrido', 'Automática', 4, 18500], ['Tesla', 'Model 3', 'Standard Range Plus', 'Elétrico', 'Automática', 4, 29900],
    ['Fiat', '500', '1.0 Hybrid Lounge', 'Híbrido', 'Manual', 4, 12900], ['Citroën', 'C3', '1.2 PureTech Shine', 'Gasolina', 'Manual', 6, 11900],
    ['Opel', 'Corsa', '1.2 Elegance', 'Gasolina', 'Manual', 4, 14500], ['Renault', 'Captur', '1.0 TCe Exclusive', 'Gasolina', 'Manual', 5, 17900],
    ['Ford', 'Focus', '1.5 EcoBlue ST-Line', 'Diesel', 'Manual', 6, 16900], ['Audi', 'A3 Sportback', '30 TDI S line', 'Diesel', 'Automática', 5, 26500],
    ['Dacia', 'Duster', '1.5 Blue dCi Prestige', 'Diesel', 'Manual', 4, 18900], ['Hyundai', 'Kauai', 'EV 39 kWh Premium', 'Elétrico', 'Automática', 5, 22500],
    ['Renault', 'Mégane Sport Tourer', '1.5 dCi Limited', 'Diesel', 'Manual', 7, 13900], ['Volkswagen', 'Polo', '1.0 TSI Life', 'Gasolina', 'Manual', 3, 17900],
    ['Mini', 'Cooper D', '1.5 Chili', 'Diesel', 'Manual', 8, 15900], ['Volvo', 'XC40', 'D3 Momentum', 'Diesel', 'Automática', 6, 27500],
    ['Kia', 'Sportage', '1.6 CRDi GT Line', 'Diesel', 'Automática', 6, 23900], ['Skoda', 'Octavia Break', '2.0 TDI Style', 'Diesel', 'Automática', 5, 22900],
    ['Renault', 'Zoe', 'R110 Intens', 'Elétrico', 'Automática', 5, 15900], ['Mercedes-Benz', 'Classe C', '220 d Avantgarde', 'Diesel', 'Automática', 7, 25900],
    ['BMW', 'Série 3 Touring', '320d Advantage', 'Diesel', 'Automática', 6, 26900], ['Peugeot', '308 SW', '1.5 BlueHDi Allure', 'Diesel', 'Manual', 6, 15900],
    ['Seat', 'Ibiza', '1.0 TSI FR', 'Gasolina', 'Manual', 4, 15900], ['Toyota', 'C-HR', '1.8 Hybrid Square', 'Híbrido', 'Automática', 6, 21900]
  ];
  var NOMES = ['Tomás', 'Beatriz', 'Gonçalo', 'Carolina', 'Vasco', 'Leonor', 'Simão', 'Matilde', 'Bernardo', 'Íris', 'Lourenço', 'Clara', 'Afonso', 'Júlia', 'Xavier', 'Alice', 'Sebastião', 'Rita'];
  var APELIDOS = ['Quintela', 'Barroso', 'Paixão', 'Lameiras', 'Serrano', 'Valadas', 'Cordeiro', 'Meireles', 'Arouca', 'Teles', 'Pimentel', 'Sardinha', 'Vilarinho', 'Brandão'];
  var LOCAIS = ['Setúbal', 'Palmela', 'Almada', 'Seixal', 'Braga', 'Guimarães', 'Barcelos', 'Lisboa', 'Sesimbra', 'Famalicão'];
  var CORES = ['Branco', 'Preto', 'Cinzento', 'Prata', 'Azul', 'Vermelho', 'Verde'];
  var ORIGENS_V = ['Retoma', 'Particular', 'Leilão', 'Importação', 'Ex-renting'];
  var ORIGENS_L = ['Portal de anúncios', 'Website', 'Instagram', 'Visita ao stand', 'Recomendação', 'Telefone'];
  var ACOES = ['Ligar para agendar visita', 'Enviar proposta por e-mail', 'Confirmar test-drive', 'Enviar simulação de financiamento', 'Avaliar retoma', 'Voltar a contactar'];
  var LETRAS = 'ABCDEFGHJKLMNPQRSTUVXZ';

  NX.standSeed = function (tenantId) {
    var T = NX.standTenants.find(function (t) { return t.id === tenantId; }), r = U.rng(tenantId), hoje = U.today(), ano = +hoje.slice(0, 4);
    function int(a, b) { return a + Math.floor(r() * (b - a + 1)); }
    function pick(a) { return a[Math.floor(r() * a.length)]; }
    function r50(n) { return Math.round(n / 50) * 50; }
    function let2() { return pick(LETRAS.split('')) + pick(LETRAS.split('')); }
    function d2() { return String(int(0, 99)).padStart(2, '0'); }
    function pessoa() { var n = pick(NOMES), a = pick(APELIDOS); return { nome: n + ' ' + a, telefone: '900 ' + int(100, 999) + ' ' + int(100, 999), email: (n + '.' + a).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + '@exemplo.pt', localidade: pick(LOCAIS) }; }
    var cat = CAT.slice().sort(function () { return r() - 0.5; }), n = 0, vendedores = T.users.filter(function (u) { return u.papel === 'vendedor'; });

    function viatura(c, i) {
      var idade = c[5], anoV = ano - idade, pvp = c[6], geral = r() < 0.15;
      var desp = [{ id: 'd' + (++n), tipo: 'Preparação', descricao: 'Limpeza e polimento', valor: int(8, 18) * 10, data: hoje }];
      if (r() < 0.7) desp.push({ id: 'd' + (++n), tipo: 'Mecânica', descricao: pick(['Revisão e mudança de óleo', 'Pastilhas e discos de travão', 'Kit de distribuição', 'Pneus novos (2)', 'Bateria e diagnóstico']), valor: int(15, 65) * 10, data: hoje });
      if (r() < 0.5) desp.push({ id: 'd' + (++n), tipo: 'Legalização', descricao: 'Inspeção periódica e registo', valor: 101, data: hoje });
      return {
        id: 'v' + String(i + 1).padStart(3, '0'), marca: c[0], modelo: c[1], versao: c[2], combustivel: c[3], caixa: c[4], ano: anoV, mes: int(1, 12),
        km: r50(idade * int(11000, 21000)), cor: pick(CORES), matricula: anoV >= 2021 ? let2() + '-' + d2() + '-' + let2() : d2() + '-' + let2() + '-' + d2(),
        precoCompra: r50(pvp * (0.80 + r() * 0.08)), precoVenda: pvp, regimeIva: geral ? 'geral' : 'margem', origem: geral ? 'Ex-renting' : pick(ORIGENS_V.slice(0, 4)),
        despesas: desp, estado: 'disponivel', dataEntrada: hoje, dataVenda: null, inspecaoAte: U.addDays(hoje, int(20, 330)), notas: ''
      };
    }

    var viaturas = [], vendas = [], clientes = [], leads = [];
    // Stock atual
    var entradas = [4, 21, 9, 14, 6, 17, 26, 33, 41, 48, 58, 67, 79, 96, 124, 12, 52];
    for (var i = 0; i < T.stock; i++) {
      var v = viatura(cat[i], i); v.dataEntrada = U.addDays(hoje, -entradas[i]);
      v.estado = i < 2 ? 'preparacao' : i < 4 ? 'reservado' : 'disponivel';
      v.despesas.forEach(function (d) { d.data = U.addDays(v.dataEntrada, int(1, 3)); });
      if (i === 5) v.inspecaoAte = U.addDays(hoje, 12);
      viaturas.push(v);
    }
    // Vendas dos últimos 6 meses (índice 5 = mês corrente)
    var k = T.stock, diaHoje = +hoje.slice(8, 10);
    T.vendidas.forEach(function (qtd, m) {
      for (var j = 0; j < qtd; j++) {
        var base = U.addMonths(hoje.slice(0, 8) + '01', m - 5), dia = m === 5 ? int(1, diaHoje) : int(1, 28), data = base.slice(0, 8) + String(dia).padStart(2, '0');
        var sv = viatura(cat[k % cat.length], k); k++;
        sv.estado = 'vendido'; sv.dataVenda = data; sv.dataEntrada = U.addDays(data, -int(18, 75));
        sv.despesas.forEach(function (d) { d.data = U.addDays(sv.dataEntrada, int(1, 5)); });
        var p = pessoa(), cid = 'c' + String(clientes.length + 1).padStart(3, '0');
        clientes.push({ id: cid, nome: p.nome, telefone: p.telefone, email: p.email, localidade: p.localidade, consentimento: r() < 0.7, criadoEm: data });
        vendas.push({ id: 's' + String(vendas.length + 1).padStart(3, '0'), viaturaId: sv.id, clienteId: cid, vendedorId: pick(vendedores).id, data: data, precoFinal: sv.precoVenda - int(0, 12) * 50, pagamento: pick(['Pronto pagamento', 'Financiamento', 'Financiamento', 'Financiamento com retoma']), garantiaMeses: pick([18, 18, 18, 36]), criadoEm: data });
        viaturas.push(sv);
      }
    });
    // Leads sobre viaturas em stock
    var fases = ['novo', 'novo', 'novo', 'contactado', 'contactado', 'contactado', 'testdrive', 'testdrive', 'proposta', 'proposta', 'ganho', 'perdido'];
    var nLeads = Math.min(fases.length, T.stock);
    for (var q = 0; q < nLeads; q++) {
      var lp = pessoa(), ativo = q < 10;
      leads.push({ id: 'l' + String(q + 1).padStart(3, '0'), nome: lp.nome, telefone: lp.telefone, email: lp.email, viaturaId: viaturas[(q * 3 + 2) % T.stock].id, origem: pick(ORIGENS_L), fase: fases[q], vendedorId: pick(vendedores).id,
        criadoEm: U.addDays(hoje, -int(1, 20)), proximaAcao: ativo ? pick(ACOES) : '', proximaData: ativo ? U.addDays(hoje, q % 4 === 1 ? -int(1, 4) : int(0, 6)) : '', notas: q % 3 === 0 ? 'Tem viatura para retoma.' : '' });
    }
    return { settings: Object.assign({ logo: null, garantiaMeses: 18 }, T.branding), viaturas: viaturas, vendas: vendas, clientes: clientes, leads: leads };
  };
})();
