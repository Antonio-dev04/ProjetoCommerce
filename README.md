# ProjetoCommerce — Inteligência de Mercado, Sourcing & Futuro ERP para E-commerce

SaaS voltado a vendedores de marketplaces (**Mercado Livre, Shopee e Amazon BR**), focado no ciclo completo de descoberta: **Produto em Alta → Onde Comprar (Fornecedores) → Lucro Líquido Real**.

## Como Rodar o Protótipo MVP Localmente

Pré-requisitos: **Node.js 22+** e **npm**.

```bash
npm install
npm run dev
```

Acesse `http://localhost:3005` no navegador.

### Scripts Úteis

- `npm run dev` — sobe o servidor de desenvolvimento Next.js.
- `npm test` — executa os testes unitários do motor de cálculo de margem (`src/lib/margin-engine.ts`).
- `npm run build` — valida tipos TypeScript e gera o build de produção.

## Funcionalidades Implementadas no Protótipo (Sprint 1)

- **Visão Geral (`/`):** KPIs consolidados, fluxo guiado em 3 passos e Top Oportunidades da Semana.
- **Radar de Produtos em Alta (`/radar` e `/radar/[id]`):** filtros por marketplace, nicho, tendência, faixa de preço e ordenação; página de detalhe com gráfico de histórico de preços (30 dias), ofertas nos 3 canais, pareamento automático de fornecedores e atalhos de busca externa.
- **Diretório Inteligente de Fornecedores (`/fornecedores`):** base curada BR com CNPJ verificado, MOQ, selo NF-e, sistema de avaliações da comunidade, controle de cota de liberação de contatos, botão de cotação pré-preenchida no WhatsApp e gerador de atalhos externos (BR + China).
- **Calculadora Automática de Margem Líquida (`/calculadora`):** motor de taxas v2026.1 para Mercado Livre (Clássico/Premium + faixas de taxa fixa < R$ 79), Shopee (Padrão/Frete Grátis Extra + taxa fixa R$ 4 + teto de R$ 100) e Amazon BR (FBM/FBA), break-even, preço sugerido por margem-alvo e comparativo lado a lado das 6 modalidades.
- **Watchlist & Simulações Salvas (`/salvos`):** monitoramento com alertas de queda/custo-alvo e histórico de simulações persistidos localmente (`localStorage`).

## Índice da Documentação

| Documento | Conteúdo |
| :--- | :--- |
| [`docs/PRD.md`](docs/PRD.md) | Visão do produto, personas, escopo detalhado do MVP, regras de negócio, monetização e métricas de sucesso. |
| [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) | Arquitetura de sistemas, stack recomendada, estratégia de coleta nos marketplaces, motor de matching e modelagem de dados. |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Plano de execução por fases e sprints, estratégia de curadoria inicial (seed) e matriz de riscos. |
