import { timingSafeEqual } from "node:crypto";
import { evaluateWatchlistAlerts } from "@/lib/alerts";
import { AppError, handleApiError, ok } from "@/lib/api-utils";
import { getCurrentSession } from "@/lib/auth";
import {
  syncMercadoLivreFeeRules,
  syncMercadoLivreRadar,
} from "@/lib/mercadolivre";

function hasValidCronSecret(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return false;

  const a = Buffer.from(token);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  try {
    const cronAuthorized = hasValidCronSecret(request);
    if (!cronAuthorized) {
      const session = await getCurrentSession();
      if (!session) {
        throw new AppError(
          "Autenticação necessária para sincronizar.",
          401,
          "UNAUTHORIZED",
        );
      }
    }

    let limit = 2;
    let syncFees = cronAuthorized;
    try {
      const body = (await request.json()) as {
        trendsPerCategory?: number;
        syncFees?: boolean;
      };
      if (
        typeof body?.trendsPerCategory === "number" &&
        Number.isFinite(body.trendsPerCategory)
      ) {
        limit = Math.min(5, Math.max(1, Math.round(body.trendsPerCategory)));
      }
      if (typeof body?.syncFees === "boolean") {
        syncFees = body.syncFees;
      }
    } catch {
      // Allow empty POST body
    }

    const result = await syncMercadoLivreRadar(limit);
    let feeSync: Awaited<ReturnType<typeof syncMercadoLivreFeeRules>> | null = null;
    if (syncFees) {
      try {
        feeSync = await syncMercadoLivreFeeRules();
      } catch (err) {
        console.warn("[ML_FEE_SYNC_WARN]", err);
      }
    }

    let alerts = null;
    try {
      alerts = await evaluateWatchlistAlerts();
    } catch (err) {
      console.warn("[ALERTS_EVAL_WARN]", err);
    }

    return ok({ ...result, feeSync, alerts });
  } catch (error) {
    return handleApiError(error);
  }
}
