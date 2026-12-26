import { and, desc, eq, gt } from "drizzle-orm";
import { getDb } from "@/db";
import {
  canonicalProducts,
  priceSnapshots,
  userAlerts,
  users,
  watchlistItems,
} from "@/db/schema";
import { newId } from "@/lib/api-utils";

export interface AlertEvaluationSummary {
  evaluated: number;
  created: number;
  emailsSent: number;
}

async function sendAlertEmail(params: {
  to: string;
  title: string;
  message: string;
  productId: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey || !params.to.includes("@")) return false;

  const from =
    process.env.ALERT_FROM_EMAIL?.trim() || "ProjetoCommerce <onboarding@resend.dev>";
  const appUrl =
    process.env.APP_URL?.trim()?.replace(/\/+$/, "") ||
    "https://projetocommerce-rbzk.onrender.com";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: `[ProjetoCommerce] ${params.title}`,
        html: `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:16px">
          <h2 style="color:#1e1136;margin-bottom:8px">${params.title}</h2>
          <p style="color:#44403c;font-size:14px;line-height:1.5">${params.message}</p>
          <a href="${appUrl}/radar/${params.productId}" style="display:inline-block;margin-top:12px;padding:10px 16px;background:#6d28d9;color:#fff;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600">
            Ver produto no Radar →
          </a>
        </div>`,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function evaluateWatchlistAlerts(): Promise<AlertEvaluationSummary> {
  const db = getDb();
  const rows = await db
    .select({
      workspaceId: watchlistItems.workspaceId,
      productId: watchlistItems.productId,
      targetBuyCost: watchlistItems.targetBuyCost,
      alertDropPct: watchlistItems.alertDropPct,
      productName: canonicalProducts.name,
      avgSalePrice: canonicalProducts.avgSalePrice,
      estimatedWholesaleCost: canonicalProducts.estimatedWholesaleCost,
      trendStatus: canonicalProducts.trendStatus,
      opportunityScore: canonicalProducts.opportunityScore,
    })
    .from(watchlistItems)
    .innerJoin(
      canonicalProducts,
      eq(watchlistItems.productId, canonicalProducts.id),
    );

  if (rows.length === 0) {
    return { evaluated: 0, created: 0, emailsSent: 0 };
  }

  const ownerRows = await db
    .select({
      workspaceId: users.workspaceId,
      email: users.email,
    })
    .from(users);
  const emailByWorkspace = new Map<string, string>();
  for (const u of ownerRows) {
    if (!emailByWorkspace.has(u.workspaceId) && u.email.includes("@")) {
      emailByWorkspace.set(u.workspaceId, u.email);
    }
  }

  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  let created = 0;
  let emailsSent = 0;

  for (const row of rows) {
    const candidates: Array<{
      type: "price_drop" | "target_cost" | "trend_surge";
      title: string;
      message: string;
    }> = [];

    // 1. Price drop check via latest 2 snapshots
    const snaps = await db
      .select({
        mlPrice: priceSnapshots.mlPrice,
        shopeePrice: priceSnapshots.shopeePrice,
        amazonPrice: priceSnapshots.amazonPrice,
      })
      .from(priceSnapshots)
      .where(eq(priceSnapshots.productId, row.productId))
      .orderBy(desc(priceSnapshots.sortOrder))
      .limit(2);

    if (snaps.length === 2) {
      const latest =
        snaps[0].mlPrice ?? snaps[0].shopeePrice ?? snaps[0].amazonPrice;
      const prev =
        snaps[1].mlPrice ?? snaps[1].shopeePrice ?? snaps[1].amazonPrice;
      if (latest && prev && prev > 0) {
        const dropPct = ((prev - latest) / prev) * 100;
        if (dropPct >= row.alertDropPct) {
          candidates.push({
            type: "price_drop",
            title: `Queda de ${dropPct.toFixed(1)}% em ${row.productName}`,
            message: `O preço médio caiu de R$ ${prev.toFixed(2)} para R$ ${latest.toFixed(2)} (meta configurada: ${row.alertDropPct}%).`,
          });
        }
      }
    }

    // 2. Target buy cost check
    if (
      row.targetBuyCost > 0 &&
      row.estimatedWholesaleCost > 0 &&
      row.estimatedWholesaleCost <= row.targetBuyCost
    ) {
      candidates.push({
        type: "target_cost",
        title: `Custo-alvo atingido: ${row.productName}`,
        message: `O custo atacado estimado (R$ ${row.estimatedWholesaleCost.toFixed(2)}) está dentro do seu alvo de R$ ${row.targetBuyCost.toFixed(2)}.`,
      });
    }

    // 3. Exploding trend check
    if (row.trendStatus === "exploding" && row.opportunityScore >= 85) {
      candidates.push({
        type: "trend_surge",
        title: `Produto em alta explosiva: ${row.productName}`,
        message: `Score de oportunidade atingiu ${row.opportunityScore}/100 no Radar.`,
      });
    }

    for (const cand of candidates) {
      const [existing] = await db
        .select({ id: userAlerts.id })
        .from(userAlerts)
        .where(
          and(
            eq(userAlerts.workspaceId, row.workspaceId),
            eq(userAlerts.productId, row.productId),
            eq(userAlerts.type, cand.type),
            gt(userAlerts.createdAt, since24h),
          ),
        )
        .limit(1);

      if (existing) continue;

      const alertId = newId("alt");
      const ownerEmail = emailByWorkspace.get(row.workspaceId) ?? "";
      const sent = ownerEmail
        ? await sendAlertEmail({
            to: ownerEmail,
            title: cand.title,
            message: cand.message,
            productId: row.productId,
          })
        : false;

      await db.insert(userAlerts).values({
        id: alertId,
        workspaceId: row.workspaceId,
        productId: row.productId,
        type: cand.type,
        title: cand.title,
        message: cand.message,
        read: false,
        emailSent: sent,
      });

      created++;
      if (sent) emailsSent++;
    }
  }

  return { evaluated: rows.length, created, emailsSent };
}
