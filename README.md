# Noveraxis Tech

Produtos de gestão para PME do setor automóvel em Portugal, com marca do cliente (nome, cor, logótipo).

| Produto | Estado | Pasta |
|---|---|---|
| **Noveraxis Stand** — gestão comercial de stands | Demonstração funcional | `apps/stand` |
| Noveraxis Oficina — oficinas e reparações | Planeado (reutiliza `core/`) | — |
| Noveraxis Rent — aluguer de viaturas | Planeado (reutiliza `core/`) | — |

## Ver a demonstração

- **Sem instalar nada:** abrir `dist/noveraxis-stand.html` com duplo clique (ficheiro único, funciona offline; só os tipos de letra precisam de internet e têm alternativa local).
- **Em desenvolvimento:** `npm run serve` e abrir `http://localhost:8080`.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run build` | Gera `dist/noveraxis-<produto>.html` (autónomo) e `.embed.html` |
| `npm test` | Testa as regras de negócio (margens, IVA, rotação, garantias) |
| `npm run smoke` | Percorre a demo num browser real (requer Playwright) em computador e telemóvel |

## Estrutura

```
core/css/noveraxis.css   Design system partilhado (temas claro/escuro, cor da marca numa variável)
core/js/nx-core.js       Utilitários, camada de dados com isolamento por empresa, autenticação
core/js/nx-ui.js         Componentes: modal, formulários declarativos, tabelas, gráficos, toasts
core/js/nx-app.js        Shell: login, navegação, rotas, aplicação da marca
apps/stand/js/           logic.js (regras), seed.js (dados fictícios), views.js (ecrãs), main.js (config)
tools/                   build, testes de lógica, teste de fumo
docs/                    PLANO.md · TECNICA.md · COMERCIAL.md
```

Sem dependências de execução e sem passo de compilação obrigatório. Todos os dados de demonstração são fictícios.
