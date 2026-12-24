import { timingSafeEqual } from "node:crypto";
import { AppError, handleApiError, ok } from "@/lib/api-utils";
import { getCurrentSession } from "@/lib/auth";
import { syncMercadoLivreRadar } from "@/lib/mercadolivre";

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
    try {
      const body = (await request.json()) as { trendsPerCategory?: number };
      if (
        typeof body?.trendsPerCategory === "number" &&
        Number.isFinite(body.trendsPerCategory)
      ) {
        limit = Math.min(5, Math.max(1, Math.round(body.trendsPerCategory)));
      }
    } catch {
      // Allow empty POST body
    }

    const result = await syncMercadoLivreRadar(limit);
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
