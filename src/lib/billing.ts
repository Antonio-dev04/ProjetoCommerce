import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { workspaces } from "@/db/schema";
import { AppError } from "@/lib/api-utils";
import {
  PAID_PLANS,
  PLAN_UNLOCK_QUOTAS,
  type PaidWorkspacePlan,
} from "@/lib/plans";

export function isBillingConfigured(): boolean {
  return Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN?.trim());
}

export function getPlanDefinition(plan: PaidWorkspacePlan) {
  const def = PAID_PLANS.find((p) => p.id === plan);
  if (!def) {
    throw new AppError("Plano inválido.", 400, "INVALID_PLAN");
  }
  return def;
}

export async function createMercadoPagoCheckout(params: {
  subscriptionId: string;
  workspaceId: string;
  userEmail: string;
  plan: PaidWorkspacePlan;
  appUrl: string;
}): Promise<{ checkoutUrl: string; preferenceId: string }> {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim();
  if (!token) {
    throw new AppError(
      "Gateway de pagamento ainda não configurado (MERCADOPAGO_ACCESS_TOKEN).",
      503,
      "BILLING_NOT_CONFIGURED",
    );
  }

  const def = getPlanDefinition(params.plan);
  const baseUrl = params.appUrl.replace(/\/+$/, "");

  const res = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      items: [
        {
          id: `plan-${def.id}`,
          title: `ProjetoCommerce — Plano ${def.name} (${def.credits} créditos/mês)`,
          quantity: 1,
          currency_id: "BRL",
          unit_price: def.monthlyPriceBRL,
        },
      ],
      payer: params.userEmail.includes("@")
        ? { email: params.userEmail }
        : undefined,
      external_reference: `${params.workspaceId}:${def.id}:${params.subscriptionId}`,
      notification_url: `${baseUrl}/api/webhooks/billing`,
      back_urls: {
        success: `${baseUrl}/planos?status=approved`,
        pending: `${baseUrl}/planos?status=pending`,
        failure: `${baseUrl}/planos?status=failure`,
      },
      auto_return: "approved",
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    id?: string;
    init_point?: string;
    message?: string;
  };

  if (!res.ok || !data.init_point || !data.id) {
    throw new AppError(
      data.message || "Falha ao criar checkout no Mercado Pago.",
      502,
      "BILLING_PROVIDER_ERROR",
    );
  }

  return { checkoutUrl: data.init_point, preferenceId: data.id };
}

export async function fetchMercadoPagoPayment(paymentId: string): Promise<{
  id: string;
  status: string;
  externalReference: string;
} | null> {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim();
  if (!token) return null;

  const res = await fetch(
    `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    },
  );
  if (!res.ok) return null;

  const data = (await res.json()) as {
    id?: number | string;
    status?: string;
    external_reference?: string;
  };

  return {
    id: String(data.id ?? paymentId),
    status: data.status ?? "",
    externalReference: data.external_reference ?? "",
  };
}

export async function activateWorkspacePlan(
  workspaceId: string,
  plan: PaidWorkspacePlan,
) {
  const db = getDb();
  const quota = PLAN_UNLOCK_QUOTAS[plan];
  await db
    .update(workspaces)
    .set({
      plan,
      monthlyUnlockQuota: quota,
      updatedAt: new Date(),
    })
    .where(eq(workspaces.id, workspaceId));
}
