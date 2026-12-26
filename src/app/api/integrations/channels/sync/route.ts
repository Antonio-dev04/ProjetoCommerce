import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { handleApiError, ok } from "@/lib/api-utils";
import { requireAdmin } from "@/lib/auth";
import { syncMarketplaceChannel } from "@/lib/marketplace-adapters";

const bodySchema = z.object({
  channel: z.enum(["amazon", "shopee", "all"]).default("all"),
  limitPerCategory: z.number().int().min(1).max(5).optional().default(2),
});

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
    const parsed = bodySchema.parse(await request.json().catch(() => ({})));
    const channels: Array<"amazon" | "shopee"> =
      parsed.channel === "all" ? ["amazon", "shopee"] : [parsed.channel];

    const results = [];
    for (const ch of channels) {
      results.push(await syncMarketplaceChannel(ch, parsed.limitPerCategory));
    }

    return ok({ results });
  } catch (error) {
    return handleApiError(error);
  }
}
