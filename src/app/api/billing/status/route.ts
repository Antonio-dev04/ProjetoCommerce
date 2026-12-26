import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { billingSubscriptions } from "@/db/schema";
import { handleApiError, ok } from "@/lib/api-utils";
import { requireSession } from "@/lib/auth";
import { isBillingConfigured } from "@/lib/billing";

export async function GET() {
  try {
    const ctx = await requireSession();
    const db = getDb();

    const subscriptions = await db
      .select()
      .from(billingSubscriptions)
      .where(eq(billingSubscriptions.workspaceId, ctx.workspace.id))
      .orderBy(desc(billingSubscriptions.createdAt))
      .limit(10);

    return ok({
      plan: ctx.workspace.plan,
      monthlyUnlockQuota: ctx.workspace.monthlyUnlockQuota,
      gatewayConfigured: isBillingConfigured(),
      subscriptions,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
