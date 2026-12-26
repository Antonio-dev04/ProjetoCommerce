# Checklist de Lançamento — Beta Fechado (Sprint 4)

## 1. Segurança & Acesso
- [ ] Trocar a senha padrão do usuário `adminPC` no Supabase (`public.users`) antes de abrir para lojistas externos.
- [ ] Confirmar `SESSION_SECRET` forte (mínimo 32 caracteres aleatórios) nas Environment Variables do Render.
- [ ] Confirmar `CRON_SECRET` configurado no Render e nos Secrets do GitHub Actions (`.github/workflows/ml-daily-sync.yml`).

## 2. Banco de Dados (Supabase)
- [ ] Confirmar backups automáticos ativos no painel do Supabase.
- [ ] Confirmar RLS habilitado em todas as tabelas (`public.billing_subscriptions`, `public.user_alerts`, `public.supplier_reports`, etc.).
- [ ] Subir a base inicial de fornecedores reais via `/admin` (Importar em Lote CSV/JSON) ou `npm run db:import-suppliers`.

## 3. Billing (Mercado Pago)
- [ ] Configurar `MERCADOPAGO_ACCESS_TOKEN` (produção) e `APP_URL` no Render.
- [ ] Validar webhook `/api/webhooks/billing` com pagamento teste de R$ 1 ou sandbox.
- [ ] Conferir planos ativos: Free (3), Starter (10), Pro (30) e Scale (50).

## 4. Alertas & Canais
- [ ] Configurar `RESEND_API_KEY` e `ALERT_FROM_EMAIL` para envio de alertas por e-mail da Watchlist.
- [ ] Opcional: configurar `KEEPA_API_KEY` (Amazon BR) e `SHOPEE_FEED_URL` (Shopee BR).

## 5. Analytics (PostHog)
- [ ] Configurar `NEXT_PUBLIC_POSTHOG_KEY` e `NEXT_PUBLIC_POSTHOG_HOST` no Render.
- [ ] Criar funil da North Star Metric no PostHog:
  `radar_product_viewed` → `margin_simulation_saved` → `supplier_contact_unlocked` → `billing_checkout_started`.
