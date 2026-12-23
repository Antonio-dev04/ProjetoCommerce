# PRD — Product Requirements Document

**Projeto:** ProjetoCommerce (nome provisório)  
**Versão:** 1.0 (MVP)  
**Foco da v1:** Inteligência de Mercado + Diretório Inteligente de Fornecedores + Calculadora de Margem Líquida  

---

## 1. Problema e Oportunidade

Vendedores de marketplaces no Brasil (Shopee, Mercado Livre, Amazon) enfrentam três gargalos recorrentes que travam o crescimento e derrubam a lucratividade:

1. **Escolha de produto no "achismo":** muitos vendedores entram tarde em produtos saturados ou sem demanda real por falta de visibilidade sobre tendências e concorrência.
2. **Dificuldade em achar fornecedores confiáveis:** mesmo quando descobrem um produto em alta, perdem horas pesquisando atacadistas no Instagram, Google, Brás/25 de Março ou sites chineses sem referência de preço mínimo, MOQ (pedido mínimo) ou reputação.
3. **Erro na precificação e margem ilusória:** cada marketplace possui estrutura própria de comissão por categoria, taxa fixa por item, coparticipação de frete, custos de anúncios (Ads) e impostos. Vendedores frequentemente descobrem tarde demais que estavam vendendo no prejuízo.

### Posicionamento Estratégico

- **Curto prazo (MVP):** Ferramenta de **Inteligência de Mercado & Sourcing** que fecha o ciclo completo: **Tendência -> Onde Comprar -> Lucro Real**.
- **Médio/Longo prazo:** Evolução natural para **gestão operacional multi-canal (ERP)**, aproveitando a base já engajada de lojistas que descobriram seus produtos vencedores dentro da plataforma.

---

## 2. Personas

### Persona A — Vendedor Iniciante / MEI (R$ 0 a R$ 30k/mês)
- **Perfil:** Vende principalmente na Shopee e Mercado Livre; opera sozinho ou com 1 pessoa.
- **Dores:** Não sabe qual produto testar com pouco capital, tem medo de cair em golpe de fornecedor falso e se confunde com as taxas dos marketplaces.
- **O que mais valoriza:** Simplicidade, lista pronta de produtos em alta com baixa barreira de entrada, fornecedores verificados com pedido mínimo acessível e calculadora mastigada.

### Persona B — Lojista Profissional / PME (R$ 30k a R$ 300k+/mês)
- **Perfil:** Opera em 2 ou 3 canais (ML, Shopee, Amazon); já usa um ERP operacional (ex.: Bling/Tiny).
- **Dores:** Precisa expandir o catálogo continuamente (curva A), monitorar guerras de preço na concorrência e negociar melhores margens com novos fornecedores.
- **O que mais valoriza:** Filtros avançados de demanda/competição, histórico de preço, alertas de oportunidade e comparação rápida de margem entre canais.

### Persona C — Curador / Administrador (Equipe Interna)
- **Perfil:** Time do ProjetoCommerce responsável por manter a qualidade do diretório de fornecedores e a atualização das tabelas de taxas.
- **Necessidades:** Painel simples para cadastrar/verificar fornecedores, moderar avaliações da comunidade, atualizar regras de comissão e monitorar saúde das coletas de dados.

---

## 3. Escopo Funcional do MVP

### Módulo 1 — Radar de Produtos em Alta
Objetivo: permitir que o usuário descubra produtos com demanda crescente e analise preço e competitividade.

- **Filtros essenciais:**
  - Marketplace (`Mercado Livre`, `Shopee`, `Amazon` — entrada gradual por canal, começando por ML).
  - Categoria e subcategoria.
  - Faixa de preço de venda (ex.: R$ 30 a R$ 150).
  - Indicador de tendência (ex.: *Em Alta*, *Crescimento Acelerado*, *Demanda Estável*).
  - Nível de concorrência estimado (número de vendedores ativos / concentração).
  - Busca por palavra-chave ou EAN/GTIN.
- **Card / Página de Detalhes do Produto:**
  - Foto, título normalizado, categoria, EAN (quando disponível) e link para o anúncio de referência.
  - Preço mínimo, preço médio e preço máximo praticados no canal.
  - **Histórico de preço** (gráfico 30/90 dias).
  - Indicadores de demanda (ex.: posição no ranking de tendências, volume estimado de vendas/reviews novos no período).
  - **Score de Oportunidade** (nota 0–100 ponderando crescimento de demanda, ticket médio, concorrência e disponibilidade de fornecedores cadastrados).
  - Ação direta: **"Ver Fornecedores"** e **"Simular Margem"**.

### Módulo 2 — Diretório Inteligente de Fornecedores (Modelo Ideia 3)
Objetivo: conectar o produto em alta diretamente às melhores opções de compra sem depender de onboarding prévio de fornecedores.

- **Base Curada pela Plataforma:**
  - Perfil do fornecedor: Nome fantasia, CNPJ (com selo de verificação básica na Receita), cidade/UF, polos atacadistas (ex.: Brás, 25 de Março, Santa Efigênia, Goiânia, Brusque, distribuidoras nacionais), nichos atendidos.
  - Condições comerciais: Pedido mínimo (MOQ em R$ ou unidades), faixa de preço estimada, emite NF-e (`Sim/Não`), envia para todo o Brasil (`Sim/Não`), prazo médio de despacho.
  - Canais de contato: Link do site/catálogo, Instagram e **botão "Cotar no WhatsApp"** com mensagem pré-preenchida contendo o nome do produto e a quantidade desejada.
- **Matching Automático Produto <-> Fornecedor:**
  - Na tela de qualquer produto do Radar, exibir fornecedores curados compatíveis por **EAN exato**, **categoria/subcategoria** e **similaridade de palavras-chave/tags**.
- **Avaliações da Comunidade (Prova Social):**
  - Usuários pagantes podem avaliar fornecedores (1 a 5 estrelas) em critérios: *Qualidade do produto*, *Cumprimento de prazo*, *Atendimento* e *Nota Fiscal*.
  - Botão de "Reportar problema / fornecedor inativo" para manter a base limpa.
- **Atalhos Inteligentes de Busca Externa:**
  - Para qualquer produto, gerar links prontos de pesquisa rápida (por termo limpo ou busca reversa por imagem) em fontes complementares: **Alibaba, 1688, AliExpress, Mercado Livre Atacado e Google Shopping Atacado**.

### Módulo 3 — Calculadora Automática de Margem Líquida & Viabilidade
Objetivo: responder em segundos *"se eu comprar por X e vender por Y neste canal, quanto sobra no meu bolso?"*.

- **Pré-preenchimento inteligente:** ao abrir a calculadora a partir de um produto do Radar, ela já traz preenchidos o preço médio de venda do canal e as regras vigentes de taxas do marketplace selecionado.
- **Parâmetros configuráveis:**
  - Canal e modalidade (ex.: ML Clássico vs. Premium; Shopee Padrão vs. Frete Grátis Extra; Amazon FBA vs. FBM).
  - Preço de venda (R$) e Custo de compra do fornecedor (R$).
  - Custos variáveis: embalagem/insumos (R$), frete/coparticipação (estimado automaticamente por faixa de preço/peso ou editável), investimento em Ads / ACOS (%).
  - Regime tributário: MEI (imposto fixo ou 0% na margem unitária), Simples Nacional (alíquota editável, ex.: 4% a 11%) ou Lucro Presumido.
- **Resultados exibidos em tempo real:**
  - **Lucro Líquido unitário (R$)**.
  - **Margem Líquida (%)** e **ROI sobre o custo (%)**.
  - **Preço mínimo de venda (Break-even)** e **Preço sugerido** para atingir uma margem-alvo (ex.: 20%).
  - **Comparativo lado a lado** entre Mercado Livre, Shopee e Amazon para o mesmo produto.
  - Botão **"Salvar Simulação"** para montar uma lista de potenciais compras.

### Módulo 4 — Watchlist, Coleções e Alertas
- Salvar produtos em listas personalizadas (ex.: *"Testar em Maio"*, *"Curva A Cozinha"*).
- Alertas automáticos (e-mail ou webhook/WhatsApp futuro) quando:
  - Um produto monitorado cair ou subir de preço acima de X%.
  - Um novo produto entrar no Top Tendências de uma categoria favorita.
  - Um novo fornecedor for cadastrado para um nicho acompanhado.

### Módulo 5 — Painel Administrativo e Curadoria
- CRUD completo de fornecedores, categorias, tags e vínculos com produtos.
- Fila de moderação para avaliações e denúncias de fornecedores.
- Gestão versionada da **Tabela de Taxas dos Marketplaces** (permite atualizar percentuais de comissão/frete sem alterar código).
- Dashboard de saúde dos jobs de coleta de dados (última execução, taxa de sucesso, erros).

### Módulo 6 — Contas, Assinaturas e Onboarding
- Cadastro/login (e-mail + senha e Google OAuth).
- Onboarding guiado (3 passos): nicho de interesse, canais em que vende e regime tributário padrão (usado como default na calculadora).
- Gestão de assinatura SaaS (checkout com Pix recorrente/cartão, upgrade/downgrade, controle de limites por plano).

---

## 4. O Que Fica Fora do Escopo do MVP (Não-Objetivos da v1)

Para garantir lançamento rápido e validação real de mercado, **não entram no MVP**:

- Emissão de NF-e / NFC-e e integração com SEFAZ.
- Sincronização bidirecional de estoque e pedidos (ERP operacional).
- Publicação/edição automática de anúncios nos marketplaces.
- Portal self-service para fornecedores gerenciarem estoque e fecharem pedidos dentro da plataforma (Marketplace B2B — previsto para Fase 3).
- Simulador tributário completo de importação formal via container/courier (previsto para Fase 2).

---

## 5. Modelo de Monetização Sugerido (SaaS)

| Plano | Preço Sugerido (R$/mês) | Público | Principais Limites / Recursos |
| :--- | :--- | :--- | :--- |
| **Free / Trial (7 dias)** | R$ 0 | Validação / Descoberta | Calculadora livre, 10 consultas/dia no Radar, visualização parcial do diretório (sem contato direto). |
| **Starter** | R$ 69 – R$ 89 | Iniciante / MEI | Radar completo (1–2 canais), acesso a até 30 contatos de fornecedores/mês, 20 produtos na Watchlist, simulações ilimitadas. |
| **Pro** | R$ 149 – R$ 199 | Lojista em escala | Todos os canais (ML, Shopee, Amazon), diretório ilimitado, histórico de 90 dias, 100 alertas ativos, comparador multicanal, exportação CSV. |
| **Scale / Equipe** | R$ 299 – R$ 399 | PME / Operação | Múltiplos usuários (até 5 assentos), 500 alertas, prioridade em pedidos de curadoria de fornecedor sob demanda, acesso antecipado às integrações ERP. |

*(Receita adicional futura na Fase 3: planos de destaque verificado para fornecedores no diretório.)*

---

## 6. Métricas de Sucesso (KPIs)

- **North Star Metric:** Número de *Ciclos Completos de Descoberta* por semana (usuário visualiza produto no Radar -> abre fornecedor -> salva simulação com margem positiva).
- **Ativação (D1):** % de novos usuários que fazem pelo menos 1 simulação de margem e clicam em 1 fornecedor nas primeiras 24h.
- **Qualidade do Diretório:** % de produtos no Top 500 do Radar com pelo menos 2 fornecedores curados compatíveis; taxa de reportes de fornecedores quebrados < 3%.
- **Negócio (primeiros 6 meses pós-MVP):** Conversão Trial -> Pago > 8%, Churn mensal < 7%.

---

## 7. Requisitos Não-Funcionais e Compliance

- **LGPD:** Minimização de dados pessoais; fornecedores cadastrados com foco em dados empresariais públicos (CNPJ, canais comerciais públicos) e mecanismo claro de remoção/correção mediante solicitação.
- **Compliance com Marketplaces:** Priorizar APIs oficiais e parceiros de dados autorizados; nunca armazenar credenciais privadas de terceiros fora de fluxos OAuth oficiais.
- **Performance:** Filtros do Radar com resposta p95 < 400ms (dados pré-agregados e indexados); cálculos da Calculadora < 50ms no cliente/servidor.
- **Confiabilidade dos Dados:** Sempre exibir o timestamp de *"Última atualização"* nos preços e avisos claros quando uma métrica for *estimativa* (ex.: volume de vendas estimado).
