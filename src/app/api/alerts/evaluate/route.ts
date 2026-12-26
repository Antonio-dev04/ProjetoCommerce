import { timingSafeEqual } from "node:crypto";
import { handleApiError, ok } from "@/lib/api-utils";
import { evaluateWatchlistAlerts } from "@/lib/alerts";
import { requireAdmin } from "@/lib/auth";

function hasValidCronSecret(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!token) return false;

  const a = Buffer.from(token);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  try {
    if (!hasValidCronSecret(request)) {
      await requireAdmin();
    }
    const summary = await evaluateWatchlistAlerts();
    return ok(summary);
  } catch (error) {
    return handleApiError(error);
  }
}
