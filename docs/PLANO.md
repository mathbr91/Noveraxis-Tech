# Plano de implementação — 7 dias até à primeira receita

Objetivo: fechar a primeira venda (sinal de instalação) em 7 dias com investimento próximo de zero.
Princípio: **vender com a demonstração; construir a produção só depois do sinal pago.**

## Decisões de arquitetura e porquê

| Decisão | Razão | Custo/risco |
|---|---|---|
| Aplicação estática sem dependências (HTML/CSS/JS) | Abre com duplo clique no portátil, funciona sem rede no stand do cliente, alojamento gratuito | Sem framework: disciplina de código necessária (mitigada pela separação core/app) |
| `core/` partilhado + `apps/<produto>` | Oficina e Rent reutilizam ~70 % (shell, UI, dados, auth, marca) | — |
| Camada de dados com adaptador e `tenantId` em todos os registos | Trocar o navegador por base de dados real sem tocar nos ecrãs | O adaptador de produção ainda não existe (ver TECNICA.md) |
| Regras de negócio isoladas e testadas (`logic.js`) | Os números mostrados ao cliente têm de estar certos | Pressupostos fiscais a validar com contabilista |
| Dados fictícios com datas relativas a "hoje" | A demo parece sempre atual, sem manutenção | Renova-se ao fim de 7 dias (alterações perdem-se) |

## Calendário

| Dia | Entrega | Estado |
|---|---|---|
| 1 | Núcleo reutilizável + Noveraxis Stand navegável + documentação | **Feito** |
| 2 | Ensaio da apresentação (guião em COMERCIAL.md); publicar demo privada; lista de 20 stands-alvo | A fazer (comercial) |
| 3–4 | 5 a 8 apresentações presenciais; recolher objeções; ajustar textos/cores por cliente (5 min cada) | A fazer |
| 4–5 | Noveraxis Oficina em demo (clonar `apps/stand`, novos ecrãs: ordens de reparação, agenda) | Planeado |
| 5–6 | Noveraxis Rent em demo (frota, contratos, calendário de disponibilidade) | Planeado |
| 6–7 | Fecho: proposta assinada + sinal. Só então arrancar produção (5–8 dias úteis) | A fazer |

## O que deliberadamente NÃO foi construído

Faturação (obriga a certificação AT — integra-se com programa certificado), publicação em portais, financiamento,
assinatura digital, app móvel nativa, relatórios avançados. Nenhum é necessário para validar a venda; todos são
vendáveis depois como módulos.

## Critério de decisão ao dia 7

| Cenário | Sinal | Ação |
|---|---|---|
| ≥ 1 sinal pago | Validação | Construir produção para esse cliente; continuar a vender com a demo |
| Interesse sem compromisso (≥ 3 "quero ver mais") | Preço ou confiança | Oferecer piloto de 30 dias com sinal reduzido; pedir referência |
| Sem interesse em 8 apresentações | Produto/segmento errado | Testar Oficina (dor mais aguda: agenda e orçamentos) antes de investir mais no Stand |
