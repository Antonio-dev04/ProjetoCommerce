# Arquitetura Técnica — ProjetoCommerce

Documento de referência técnica para o MVP (Inteligência de Mercado + Diretório Inteligente de Fornecedores + Calculadora de Margem) com fundação preparada para evoluir para um ERP multi-canal nas fases seguintes.

---

## 1. Princípios Arquiteturais

1. **Separação clara entre App SaaS e Pipeline de Dados:** a experiência do usuário (Web App + API) nunca faz scraping nem chama APIs lentas de marketplaces em tempo real durante a navegação; ela lê de um banco estruturado e cacheado.
2. **Design orientado a evolução (ERP-ready):** autenticação multi-tenant (`workspaces`), catálogo normalizado por `EAN/SKU` e histórico temporal já estruturados para receber módulos de estoque, pedidos e integrações OAuth de lojistas na Fase 2/3 sem reescrever a base.
3. **Regras de negócio configuráveis via banco:** tabelas de comissão, taxa fixa e faixas de frete dos marketplaces são versionadas em banco de dados, evitando deploys emergenciais a cada mudança de política da Shopee/ML/Amazon.
4. **Custo enxuto na fase inicial:** arquitetura modular (monólito modular + workers assíncronos) para rodar com baixo custo operacional no MVP e escalar horizontalmente apenas onde houver gargalo (workers de coleta).

---

## 2. Diagrama de Arquitetura (Alto Nível)

```mermaid
flowchart TD
    User["Lojista / Navegador"] --> Web["Frontend & BFF (Next.js / TypeScript)"]
    Admin["Equipe Curadoria"] --> Web

    Web --> API["Core API (Modular Monolith)"]
    API --> PG[("PostgreSQL + pgvector")]
    API --> Redis[("Redis Cache & Filas")]
    API --> R2["Object Storage (Imagens / Exports)"]
    API --> Billing["Gateway Pagamento (Asaas / Stripe)"]

    Scheduler["Agendador (Cron / Queue Scheduler)"] --> Queue["Fila de Jobs (BullMQ / Celery)"]
    Queue --> WorkerML["Worker Mercado Livre (API Oficial)"]
    Queue --> WorkerAMZ["Worker Amazon (Provedor / SP-API)"]
    Queue --> WorkerSHP["Worker Shopee (Fontes / Parceiros)"]
    Queue --> WorkerNorm["Worker Normalização, Score & Matching"]

    WorkerML --> PG
    WorkerAMZ --> PG
    WorkerSHP --> PG
    WorkerNorm --> PG
    WorkerNorm --> Redis
```

---

## 3. Stack Tecnológica Recomendada

| Camada | Recomendação | Por quê? |
| :--- | :--- | :--- |
| **Frontend + BFF** | **Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui** | Produtividade altíssima para dashboards ricos em tabelas, gráficos (Recharts/ECharts) e SEO nas páginas públicas (ex.: calculadora gratuita para aquisição orgânica). |
| **Core API** | **Node.js (NestJS ou Fastify) com TypeScript** *(ou rotas do Next + serviço dedicado)* | Compartilha tipos/validações (Zod) com o frontend; excelente ecossistema para filas (BullMQ) e webhooks de billing. |
| **Workers de Coleta & Dados** | **Python (FastAPI/Celery ou workers leves)** | Melhor ecossistema para pipelines de dados, parsing, cálculo de score, NLP/embeddings para normalização de produtos e matching com fornecedores. |
| **Banco de Dados Principal** | **PostgreSQL 16+ (com `pg_trgm` e `pgvector`)** | Resolve relacional, busca textual fuzzy (`pg_trgm`) e busca semântica (`pgvector`) no mesmo banco — sem precisar manter Elasticsearch ou Pinecone no MVP. |
| **Cache e Filas** | **Redis (Upstash ou gerenciado)** | Cache de consultas populares do Radar, rate limiting por plano e filas de jobs assíncronos. |
| **Storage de Mídia** | **Cloudflare R2 ou AWS S3** | Armazenamento barato de thumbnails/imagens de produtos e exportações CSV sem custo elevado de egress (R2). |
| **Autenticação** | **Clerk / Auth.js / Supabase Auth** | Suporte rápido a Google OAuth, e-mail/senha e controle de organizações (`workspaces`). |
| **Pagamentos (Brasil)** | **Asaas ou Pagar.me** *(ou Stripe + Pix)* | Essencial suportar **Pix recorrente / boleto / cartão** no mercado brasileiro de PMEs/MEIs. |
| **Observabilidade** | **Sentry + Logs estruturados (Better Stack / Grafana Cloud)** | Rastreamento rápido de falhas nos workers de coleta e erros de API. |

---

## 4. Estratégia de Coleta de Dados por Marketplace

Este é o ponto técnico mais sensível do produto. A estratégia deve combinar **APIs oficiais** onde existirem e **provedores especializados de dados** onde o acesso público for restrito, evitando engenharia frágil de bypass ou riscos jurídicos.

### 4.1 Mercado Livre (Canal 1 — Prioridade do MVP)
- **Fonte:** API oficial do Mercado Livre (`api.mercadolibre.com`), utilizando OAuth de aplicação registrada.
- **Endpoints úteis:**
  - Tendências por país e por categoria (`/trends/MLB`, `/trends/MLB/{category_id}`).
  - Árvore de categorias (`/sites/MLB/categories`) e atributos.
  - Busca pública e metadados de anúncios/catálogo (`/sites/MLB/search`, `/items`, `/products`) respeitando rate limits e políticas da plataforma.
- **Frequência sugerida:** Tendências a cada 6h; snapshots de preço dos produtos rastreados 1x/dia (ou 2x/dia para itens em Watchlist ativa).

### 4.2 Amazon Brasil (Canal 2)
- **Desafio:** A SP-API oficial exige autorização por conta de vendedor e não é aberta para varredura geral de catálogo sem conta vinculada.
- **Estratégia recomendada para o MVP:**
  - Integrar via **API de dados de mercado especializada** (ex.: **Keepa API** ou **Rainforest API**), que já entrega histórico de preço, Best Sellers Rank (BSR), Buy Box e número de vendedores na Amazon BR com SLA estável e baixo esforço de manutenção.
  - Na Fase 2, adicionar OAuth da **SP-API** para lojistas conectarem suas próprias contas (ERP/analytics próprio).

### 4.3 Shopee Brasil (Canal 3)
- **Desafio:** A Shopee Open Platform é focada em operações do lojista autenticado (pedidos, anúncios, logística) e impõe proteções anti-bot rígidas em páginas públicas.
- **Estratégia recomendada para o MVP:**
  - Avaliar parceiros/provedores de dados comerciais para ranking de categorias e preços públicos (ex.: provedores de dados de e-commerce / datasets licenciados) combinados com curadoria inicial dos nichos prioritários.
  - Desenhar os conectores atrás de uma **interface padronizada (`MarketplaceAdapter`)** para que trocar ou adicionar uma fonte de dados não impacte o restante do sistema.

### 4.4 Normalização e Score de Oportunidade
Cada item coletado passa por um pipeline de normalização:
1. **Limpeza de título e extração de atributos** (marca, variação, unidade, EAN/GTIN quando presente).
2. **Agrupamento de ofertas:** múltiplos anúncios do mesmo produto (mesmo EAN ou alta similaridade semântica via `pgvector`) são consolidados em um `canonical_product`, permitindo calcular preço mínimo, mediano e número de competidores.
3. **Cálculo do Score de Oportunidade (0–100):**
   - Pondera: velocidade de crescimento (ranking/reviews recentes), faixa de preço saudável (ticket que comporta frete + taxa), nível de saturação (concorrentes) e presença de fornecedor curado na base.

---

## 5. Motor de Matching Produto <-> Fornecedor

Para que a **Ideia 3** entregue magia desde o primeiro acesso, o matching funciona em **3 camadas com fallback**:

1. **Match Exato (Prioridade 1):** cruzamento por `EAN/GTIN` ou vínculo manual feito pela equipe de curadoria (`supplier_product_links`).
2. **Match Semântico (Prioridade 2):** embeddings (`pgvector`) comparando o título/descrição normalizada do produto com o catálogo resumido e tags de especialidade do fornecedor.
3. **Match por Categoria/Nicho (Prioridade 3):** fornecedores verificados da mesma subcategoria + geração automática dos **atalhos inteligentes de busca externa** (URLs parametrizadas para busca por termo limpo ou imagem em Alibaba, 1688, AliExpress e atacadistas BR).

---

## 6. Motor de Regras de Taxas & Calculadora de Margem

Em vez de deixar comissões *hardcoded* no frontend, o sistema mantém uma tabela versionada `marketplace_fee_rules`:

- **Entradas da função de cálculo:**
  - `marketplace` (`mercadolivre`, `shopee`, `amazon`)
  - `listing_type` (ex.: `classico`, `premium`, `frete_gratis_extra`, `fba`, `fbm`)
  - `category_id`
  - `sale_price`, `unit_cost`, `packaging_cost`, `shipping_cost` (ou tabela estimada por faixa de preço/peso)
  - `tax_rate_pct` (regime do usuário), `ads_acos_pct`
- **Saídas:**
  - `marketplace_commission_value`
  - `fixed_fee_value` (ex.: taxa fixa por item abaixo de R$ 79 no ML ou taxa fixa Shopee)
  - `tax_value`, `ads_value`, `total_deductions`
  - `net_profit`, `net_margin_pct`, `roi_pct`, `breakeven_price`
- **Vantagem:** a mesma função pura em TypeScript pode rodar no backend (para pré-calcular margens estimadas em lote no Radar) e no frontend (para resposta instantânea enquanto o usuário arrasta sliders de preço/custo).

---

## 7. Modelagem de Dados (Entidades Principais)

```mermaid
erDiagram
    WORKSPACES ||--o{ USERS : has
    WORKSPACES ||--o{ SUBSCRIPTIONS : has
    WORKSPACES ||--o{ WATCHLIST_ITEMS : owns
    WORKSPACES ||--o{ MARGIN_SIMULATIONS : saves

    CATEGORIES ||--o{ CANONICAL_PRODUCTS : classifies
    CANONICAL_PRODUCTS ||--o{ MARKETPLACE_LISTINGS : aggregates
    MARKETPLACE_LISTINGS ||--o{ PRICE_SNAPSHOTS : records

    SUPPLIERS ||--o{ SUPPLIER_CATEGORIES : serves
    SUPPLIERS ||--o{ SUPPLIER_PRODUCT_LINKS : supplies
    SUPPLIERS ||--o{ SUPPLIER_REVIEWS : receives
    CANONICAL_PRODUCTS ||--o{ SUPPLIER_PRODUCT_LINKS : matched_with

    CANONICAL_PRODUCTS ||--o{ WATCHLIST_ITEMS : tracked_in
    CANONICAL_PRODUCTS ||--o{ MARGIN_SIMULATIONS : simulated_for
    USERS ||--o{ SUPPLIER_REVIEWS : writes
```

### Resumo das Tabelas Críticas
- **`workspaces` & `users`:** suporte nativo a contas multi-usuário desde o início (preparado para planos Scale e futuro ERP).
- **`canonical_products`:** produto consolidado (nome normalizado, EAN, categoria, imagem principal, embedding vetorial, `opportunity_score`, métricas agregadas).
- **`marketplace_listings`:** anúncios específicos de cada canal ligados ao `canonical_product` (URL, canal, preço atual, vendedor, status).
- **`price_snapshots`:** série temporal leve (`listing_id`, `captured_at`, `price`, `rank_position`, `reviews_count`, `stock_signal`) — particionada por mês quando crescer.
- **`suppliers`:** dados cadastrais (razão social, CNPJ, selo de verificação, UF/cidade, polo, MOQ, emite NF-e, WhatsApp, catálogo URL, nota média calculada).
- **`supplier_product_links`:** vínculo direto produto <-> fornecedor com faixa de custo atacado estimada e origem (`curated`, `community`, `semantic`).
- **`supplier_reviews`:** avaliações moderáveis por usuário autenticado (`rating`, `quality_score`, `delivery_score`, `comment`, `status`).
- **`marketplace_fee_rules`:** regras de comissão e taxas fixas com `effective_from` e `effective_to`.
- **`margin_simulations`:** simulações salvas pelo lojista para comparação e histórico de decisão.
- **`ingestion_jobs`:** auditoria de execuções dos workers de coleta (canal, início, fim, itens atualizados, erros).

---

## 8. Segurança, Performance e Custos Estimados (MVP)

### Segurança e Proteção contra Abuso
- **Proteção do Diretório de Fornecedores:** evitar raspagem da sua base curada limitando a revelação de contatos (WhatsApp/site) por cota mensal/diária por plano, registrando `supplier_contact_unlocks` e aplicando rate limit no Redis.
- **Isolamento Multi-tenant:** todas as queries de dados privados (`watchlists`, `margin_simulations`, `workspaces`) filtradas obrigatoriamente por `workspace_id`.

### Estimativa de Infraestrutura Inicial (MVP / Primeiros 200–500 usuários)
- **Frontend/API (Vercel / Railway / Fly.io):** ~US$ 20 – 40/mês
- **PostgreSQL gerenciado (Neon / Supabase / RDS t4g.micro):** ~US$ 15 – 35/mês
- **Redis gerenciado (Upstash):** ~US$ 0 – 15/mês
- **Storage (Cloudflare R2):** ~US$ 0 – 5/mês
- **Workers Python (Railway / Fly.io / VPS):** ~US$ 10 – 25/mês
- **Provedores de dados externos (ex.: Keepa API para Amazon):** ~US$ 50 – 100/mês (escalável conforme demanda)
- **Total estimado inicial:** **~US$ 100 a US$ 220/mês** (infraestrutura extremamente enxuta para validar tração e receita recorrente).
