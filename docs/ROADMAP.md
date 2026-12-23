# Roadmap Técnico e de Produto — ProjetoCommerce

Plano de execução progressivo desenhado para **gerar valor rápido**, validar monetização com risco mínimo e pavimentar o caminho até um ecossistema completo de Sourcing + ERP.

---

## Visão das Grandes Fases

| Fase | Horizonte | Foco Principal | Resultado Esperado |
| :--- | :--- | :--- | :--- |
| **Fase 0** | Semanas 1–2 | Validação + Curadoria Seed | 3–5 nichos definidos, 100+ fornecedores verificados, protótipo validado com sellers reais. |
| **Fase 1 (MVP)** | Semanas 3–10 | Radar + Diretório (Ideia 3) + Calculadora | SaaS em produção com Mercado Livre (+ expansão Shopee/Amazon), billing ativo e primeiros clientes pagantes. |
| **Fase 2** | Meses 4–6 | Importação (Ideia 1) + Inteligência Avançada + Integrações ERP | Simulador completo de importação (China/1688/Alibaba), busca por imagem e integração com Bling/Tiny. |
| **Fase 3** | Meses 7–12+ | Portal B2B (Ideia 2) + Módulos de ERP Multi-canal | Fornecedores gerenciando catálogos próprios + gestão operacional leve (estoque, anúncios, DRE e fiscal via parceiro). |

---

## Fase 0 — Descoberta, Nichos e Curadoria Seed (Semanas 1–2)

Antes de tentar cobrir *todos* os produtos do Brasil, o segredo de um diretório curado de alto valor é começar com **densidade nos nichos que mais vendem** em marketplaces:

- **Sugestão de 5 nichos iniciais:**
  1. Casa, Cozinha e Utilidades Domésticas
  2. Eletrônicos e Acessórios de Celular
  3. Beleza, Saúde e Cuidados Pessoais
  4. Pet Shop
  5. Ferramentas / Automotivo leve
- **Entregáveis da Fase 0:**
  - Planilha/seed estruturada com **100 a 150 fornecedores reais e verificados** (CNPJ ativo, WhatsApp validado, MOQ, emissão de NF-e, nicho e principais produtos).
  - Mapeamento atualizado das tabelas de comissão e taxas fixas (ML Clássico/Premium, Shopee Padrão/Frete Grátis Extra, Amazon FBA/FBM).
  - Entrevista rápida com 10–15 vendedores de Shopee/ML para validar disposição a pagar e priorizar filtros do Radar.

---

## Fase 1 — Desenvolvimento do MVP (Semanas 3–10)

Organizado em **4 Sprints de 2 semanas**:

### Sprint 1 (Semanas 3–4) — Fundação + Calculadora de Margem
*Meta: colocar no ar a primeira ferramenta útil (que também serve como isca gratuita de aquisição/SEO).*
- Setup do monorepo/repositório (Next.js + TypeScript + PostgreSQL + Prisma/Drizzle + Redis).
- Autenticação (e-mail + Google OAuth) e estrutura multi-tenant (`workspaces`).
- Modelagem inicial do banco e seed das regras de taxas (`marketplace_fee_rules`).
- **Calculadora de Margem Líquida v1** (ML, Shopee e Amazon lado a lado, com salvamento de simulações para usuários logados).
- Painel Admin básico para gerenciar regras de taxas e fornecedores.

### Sprint 2 (Semanas 5–6) — Pipeline Mercado Livre + Radar de Produtos v1
*Meta: o usuário já descobre produtos em alta reais com histórico de preço.*
- Integração com a **API oficial do Mercado Livre** (worker agendado de tendências e busca por categoria nos 5 nichos iniciais).
- Rotina de normalização de produtos e gravação diária de `price_snapshots`.
- Cálculo da v1 do **Score de Oportunidade**.
- **Tela do Radar de Produtos v1:** listagem paginada, filtros (categoria, faixa de preço, tendência, concorrência), página de detalhes com gráfico de histórico de preço e botão *"Simular Margem"* já pré-preenchido.

### Sprint 3 (Semanas 7–8) — Diretório Inteligente de Fornecedores (Ideia 3)
*Meta: fechar o loop completo "Produto em Alta -> Onde Comprar -> Lucro Real".*
- Importação da base seed (100–150 fornecedores) no banco + geração de embeddings (`pgvector`) e índices `pg_trgm`.
- **Motor de Matching** (vínculo curado -> semântico -> categoria) exibindo fornecedores compatíveis dentro da página de cada produto no Radar.
- Página pública/interna do **Diretório de Fornecedores** com filtros (nicho, UF/polo, MOQ, emite NF-e, nota média).
- Botão **"Cotar no WhatsApp"** com mensagem pré-preenchida + **atalhos inteligentes de busca externa** (Alibaba, 1688, AliExpress, atacado BR).
- Sistema de **avaliações da comunidade** e fluxo de reporte de problemas no Admin.
- Controle de cota de desbloqueio de contatos (anti-scraping e diferenciação entre planos).

### Sprint 4 (Semanas 9–10) — Expansão de Canais, Alertas, Billing e Beta Fechado
*Meta: produto pronto para cobrar os primeiros assinantes.*
- Integração do **Canal 2 (Amazon BR)** via provedor de dados (ex.: Keepa API) e **Canal 3 (Shopee)** via adaptador de dados/curadoria inicial.
- **Watchlist e Alertas** por e-mail (variação de preço e novos produtos em tendência).
- Integração com gateway de pagamento BR (Pix recorrente + cartão) e enforcement de limites por plano (Free / Starter / Pro).
- Instrumentação de analytics (PostHog) para acompanhar a North Star Metric.
- Lançamento do **Beta Fechado** (20–50 lojistas convidados) + rodada de correções rápidas.

---

## Fase 2 — Expansão de Sourcing & Inteligência Avançada (Meses 4–6)

Com o MVP validado e receita recorrente ativa:

- **Evolução para Ideia 1 — Simulador de Importação Completa:**
  - Cálculo de custo landed (FOB China em USD, cotação do dólar + IOF, frete aéreo/marítimo, Imposto de Importação, IPI, PIS/COFINS, ICMS estadual, despachante/armazenagem) comparado automaticamente ao atacado nacional.
- **Busca Reversa por Imagem (AI Vision):** o lojista sobe a foto de qualquer produto (ou clica num item do Radar) e o sistema sugere produtos equivalentes em fornecedores e marketplaces.
- **Conexão OAuth com a Conta do Lojista (ML / Shopee):**
  - Importar os anúncios atuais do usuário para mostrar *onde ele está perdendo margem* e *quais produtos complementares* estão em alta no mesmo nicho.
- **Integrações de Saída com ERPs:** exportar SKUs/simulações direto para **Bling** e **Tiny** (reduz atrito com lojistas PME antes de termos nosso próprio ERP).

---

## Fase 3 — Portal B2B & Evolução para ERP Multi-canal (Meses 7–12+)

- **Evolução para Ideia 2 — Portal do Fornecedor (B2B):**
  - Fornecedores verificados ganham login próprio para atualizar tabelas de preço, estoque atacado, responder cotações dentro da plataforma e contratar planos de destaque verificado.
- **Módulos de ERP Leve (Multi-canal):**
  - Controle de estoque unificado (sincronização de saldo entre ML, Shopee e Amazon).
  - Central de pedidos e etiquetas de envio.
  - Financeiro / DRE real por SKU (cruzando vendas reais com os custos de fornecedor cadastrados no sourcing).
  - Emissão fiscal (NF-e): recomendada via **API fiscal especializada** (ex.: Focus NFe, PlugNotas, Nuvem Fiscal) em vez de desenvolver motor fiscal próprio do zero.

---

## Matriz de Riscos e Mitigações

| Risco | Impacto | Probabilidade | Mitigação Prática |
| :--- | :--- | :--- | :--- |
| **Bloqueio ou mudança nas APIs/coleta de Shopee e Amazon** | Alto | Alta | Desacoplar coleta via `MarketplaceAdapter`; começar com API oficial do ML; usar provedores especializados de dados (ex.: Keepa) na Amazon; nunca depender de um único método frágil. |
| **Base de fornecedores desatualizada ou com golpes** | Alto | Média | Verificação de CNPJ + contato antes da publicação; reviews verificados da comunidade; botão de reporte rápido com suspensão automática após X denúncias. |
| **Usuários copiando a lista inteira de fornecedores no 1º mês e cancelando (Churn)** | Alto | Alta | Limitar desbloqueios de contato por mês conforme plano; gerar retenção contínua com **Radar atualizado diariamente**, **Alertas de preço** e **Calculadora salva** (valor recorrente, não apenas uma lista estática). |
| **Mudanças frequentes de comissão/frete nos marketplaces** | Médio | Alta | Regras versionadas em banco (`marketplace_fee_rules`) editáveis no Admin + aviso de última data de verificação na calculadora. |
| **Escopo inflar cedo demais para ERP completo** | Alto | Média | Manter foco estrito na North Star Metric (Ciclos de Descoberta) na Fase 1; só iniciar módulos de estoque/pedidos após validar retenção e PMF do módulo de Inteligência + Sourcing. |
