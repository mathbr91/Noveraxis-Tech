/* Parâmetros legais e de mercado (Portugal continental). ÚNICO ficheiro a rever quando a lei ou as taxas mudam.
   Recolhidos em 26-12-2026 de fontes secundárias; confirmar em bportugal.pt e portaldasfinancas.gov.pt. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  root.REGRAS = {
    recolha: '2026-12-26',
    // TAEG máximas do crédito aos consumidores (Banco de Portugal), por trimestre do contrato
    taegMax: [
      { de: '2026-10-01', ate: '2026-12-31', nome: '4.º trimestre de 2026', auto: { novo: 11.2, usado: 14.3 }, pessoal: { geral: 15.0, especial: 8.2 } },
      { de: '2027-01-01', ate: '2027-03-31', nome: '1.º trimestre de 2027', auto: { novo: 11.0, usado: 14.3 }, pessoal: { geral: 15.1, especial: 8.1 } }
    ],
    // Médias mensais de novembro de 2026
    euribor: { nome: 'média de novembro de 2026', m3: 2.787, m6: 3.033, m12: 3.314 },
    // Imposto do Selo (Tabela Geral). Frações, não percentagens.
    selo: {
      consumo: { mes: 0.00141, ano1: 0.0176, ano5: 0.0176 }, // verba 17.2
      geral: { mes: 0.0004, ano1: 0.005, ano5: 0.006 },      // verba 17.1
      juros: 0.04, comissoes: 0.04,                          // verba 17.3
      aquisicao: 0.008                                       // verba 1.1
    },
    limiteConsumo: 75000, // DL 133/2009: acima disto não se aplica o regime do crédito aos consumidores
    // Recomendação Macroprudencial 1/2026 (contratos avaliados desde 1-8-2026)
    macro: {
      dsti: 45, ltv: { hpp: 90, outra: 80 },
      prazo: { auto: 120, pessoal: 84, casaJovem: 480, casa: 420 }, idadeJovem: 35,
      choque: [[60, 0.5], [120, 1], [Infinity, 1.5]] // agravamento da taxa (p.p.) por prazo, só taxa variável/mista
    },
    // IMT, habitação, continente. Limites dos escalões; as parcelas a abater são calculadas.
    imt: {
      2026: { esc: [106346, 145470, 198347, 330539], fimHpp: 660982, fimOutra: 633931, topo: 1150853 },
      // 2027: +2,3 % (OE2027). Confirmados: 108 792, 338 141, 676 185 e 1 177 323; os restantes resultam da mesma atualização.
      2027: { esc: [108792, 148816, 202909, 338141], fimHpp: 676185, fimOutra: 648511, topo: 1177323, provisorio: true }
    }
  };
})();
