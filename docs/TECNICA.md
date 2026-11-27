# Documentação técnica

## 1. Demonstração vs. produção

| Componente | Nesta versão | Pronto para produção? | Trabalho em falta |
|---|---|---|---|
| Interface, design system, responsivo, temas | Completo | **Sim** | — |
| Regras de negócio (`apps/stand/js/logic.js`) | Completo, com testes | **Sim** (validar fiscalidade) | Confirmação por contabilista certificado |
| Marca por empresa (nome, cor, logótipo) | Completo | **Sim** | — |
| Persistência | `localStorage` do navegador | **Não** | Adaptador de API (secção 3) |
| Autenticação | Escolha de perfil sem palavra-passe | **Não** | Fornecedor real (secção 3) |
| Isolamento entre empresas | Chave de armazenamento + `tenantId` no cliente | **Não** — é ilustrativo | RLS no servidor (secção 4) |
| Permissões (admin/vendas) | Aplicadas na interface | **Não** — contornável no browser | Aplicar também no servidor |
| Fotografias | Ilustração SVG | **Não** | Armazenamento de ficheiros |
| Documento de venda | Resumo interno imprimível | Parcial | Nunca substitui fatura certificada |

Regra: **nada do que corre só no navegador é uma garantia de segurança.** A demo mostra o comportamento; a
produção tem de o impor no servidor.

## 2. Arquitetura

- `NX.util` — formatação pt-PT, datas, PRNG determinístico para dados de demo.
- `NX.store` — `open({product, tenantId, seed})`, `list/get/insert/update/remove(coleção)`, `settings()`.
  O tenant é fixado em `open()` a partir da sessão; nenhuma chamada aceita tenant da interface.
  Persistência atrás de um adaptador `{load, save, remove}` (`NX.store.setAdapter`).
- `NX.auth` — `login/logout/session/user/can(permissão)`.
- `NX.ui` — `modal`, `confirm`, `formModal` (formulários declarativos), `barChart`, `badge`, `toast`, tooltips.
- `NX.app.start(config)` — recebe `{product, tenants, seed, routes, nav}`; cada rota devolve `{title, html, actions, mount}`.
- Rotas por hash simples (`#viaturas`, `#viatura-v003`).

**Criar um novo produto (Oficina, Rent):** copiar `apps/stand`, reescrever `seed.js`, `logic.js`, `views.js` e a
lista `nav` em `main.js`. `core/` não se altera. `node tools/build.mjs oficina` gera o ficheiro único.

**Personalizar para um cliente (5 minutos):** editar `branding` em `seed.js` (nome, cor, morada) ou usar o ecrã
Definições durante a reunião.

## 3. Caminho para produção (estimativa: 5–8 dias úteis para o primeiro cliente)

Opção recomendada: **Supabase** (PostgreSQL gerido, região UE, autenticação e RLS incluídas).

| Passo | Trabalho | Dias |
|---|---|---|
| Esquema + RLS (secção 4) | SQL e testes de isolamento entre dois tenants | 1 |
| Autenticação | E-mail + palavra-passe, recuperação, convite de utilizadores | 1 |
| Adaptador de dados | `NX.store` passa a assíncrono (ou cache local + sincronização); ecrãs com estados de carregamento | 2–3 |
| Fotografias | Storage com políticas por tenant | 0,5 |
| Cópias de segurança, registo de erros, domínio | Configuração | 0,5 |
| RGPD | Acordo de subcontratação, política de privacidade, exportar/apagar cliente | 1 |

Ponto de atenção: `NX.store` é síncrono. A passagem a rede obriga a tornar as leituras assíncronas — é o maior
item de trabalho e está contido em `nx-core.js` + chamadas `S.list/get` nos ecrãs.

Alternativas: PocketBase num VPS (≈5 €/mês, mais controlo, mais manutenção) ou Firebase (dados fora da UE por
omissão — menos adequado).

## 4. Modelo de dados e isolamento (PostgreSQL)

```sql
create table empresas (id uuid primary key default gen_random_uuid(), nome text not null, cor text, logo_url text, nif text, morada text);
create table membros  (user_id uuid references auth.users, empresa_id uuid references empresas, papel text check (papel in ('admin','vendedor')), primary key (user_id, empresa_id));
create table viaturas (id uuid primary key default gen_random_uuid(), empresa_id uuid not null references empresas,
  marca text, modelo text, versao text, matricula text, ano int, km int, combustivel text, caixa text, cor text, origem text,
  preco_compra numeric, preco_venda numeric, regime_iva text check (regime_iva in ('margem','geral')),
  estado text, data_entrada date, data_venda date, inspecao_ate date, notas text);
create table despesas (id uuid primary key default gen_random_uuid(), empresa_id uuid not null, viatura_id uuid references viaturas on delete cascade, tipo text, descricao text, valor numeric, data date);
create table clientes (id uuid primary key default gen_random_uuid(), empresa_id uuid not null, nome text, telefone text, email text, localidade text, consentimento boolean default false);
create table leads    (id uuid primary key default gen_random_uuid(), empresa_id uuid not null, nome text, telefone text, email text, viatura_id uuid, origem text, fase text, vendedor_id uuid, proxima_acao text, proxima_data date, notas text, criado_em date default current_date);
create table vendas   (id uuid primary key default gen_random_uuid(), empresa_id uuid not null, viatura_id uuid, cliente_id uuid, vendedor_id uuid, data date, preco_final numeric, pagamento text, garantia_meses int);

-- Isolamento: repetir para cada tabela com empresa_id
alter table viaturas enable row level security;
create policy viaturas_da_empresa on viaturas using (empresa_id in (select empresa_id from membros where user_id = auth.uid()))
  with check (empresa_id in (select empresa_id from membros where user_id = auth.uid()));
```

Custos e margens ocultos ao perfil de vendas: expor `viaturas` através de uma *view* sem `preco_compra` para o
papel `vendedor`, e reservar a tabela `despesas` a `admin`.

## 5. Publicar demonstrações privadas a custo mínimo

| Opção | Custo | Privacidade | Quando usar |
|---|---|---|---|
| Ficheiro `dist/noveraxis-stand.html` no portátil ou enviado por e-mail | 0 € | Total (não está online) | Apresentação presencial; funciona sem rede |
| Cloudflare Pages + Cloudflare Access (código por e-mail) | 0 € (até 50 utilizadores) | Só os e-mails autorizados entram | Deixar o cliente explorar depois da reunião |
| Netlify/Vercel com URL não divulgado | 0 € | Fraca (quem tiver o link entra) | Só com dados fictícios |

Na demo os dados ficam no navegador de cada pessoa: dois clientes a ver o mesmo link não veem as alterações um do outro.

## 6. Pressupostos das regras de negócio

- Preços com IVA incluído; taxa de 23 % (continente). Madeira e Açores têm taxas diferentes — parametrizar.
- Regime da margem: IVA = (venda − compra) × 23/123, nunca negativo. Regime geral: mesmo cálculo, podendo dar crédito.
- O IVA das despesas de preparação não é considerado dedutível (pressuposto conservador).
- Garantia: 18 ou 36 meses a contar da venda, configurável.
- **Confirmar todos estes pontos com o contabilista certificado do cliente antes de os apresentar como definitivos.**

## 7. Verificação efetuada

- `npm test` — 12 verificações das regras (margem, IVA nos dois regimes, preço mínimo, rotação, garantia, datas).
- `npm run smoke` — browser real, 1366 px (claro) e 390 px (escuro): login, painel, filtros, simulador, despesa,
  venda → documento, leads, clientes, marca, persistência após recarregar, reposição, perfil de vendas sem dados
  financeiros, rota protegida, isolamento entre as duas empresas, ausência de scroll horizontal e de erros de consola.
- Não verificado: Safari/iOS e Firefox reais, impressão em papel, arrastar cartões em ecrã tátil (há seletor alternativo).
