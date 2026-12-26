import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { billingSubscriptions } from "@/db/schema";
import { handleApiError, newId, ok } from "@/lib/api-utils";
import { requireSession } from "@/lib/auth";
import { createMercadoPagoCheckout, getPlanDefinition } from "@/lib/billing";

const checkoutSchema = z.object({
  plan: z.enum(["starter", "pro", "scale"]),
});

export async function POST(request: Request) {
  try {
    const ctx = await requireSession();
    const body = checkoutSchema.parse(await request.json());
    const def = getPlanDefinition(body.plan);
    const db = getDb();

    const subscriptionId = newId("sub");
    await db.insert(billingSubscriptions).values({
      id: subscriptionId,
      workspaceId: ctx.workspace.id,
      plan: body.plan,
      provider: "mercadopago",
      status: "pending",
      amountBRL: def.monthlyPriceBRL,
    });

    const origin =
      process.env.APP_URL?.trim() ||
      new URL(request.url).origin;

    const { checkoutUrl, preferenceId } = await createMercadoPagoCheckout({
      subscriptionId,
      workspaceId: ctx.workspace.id,
      userEmail: ctx.user.email,
      plan: body.plan,
      appUrl: origin,
    });

    await db
      .update(billingSubscriptions)
      .set({ externalId: preferenceId, updatedAt: new Date() })
      .where(eq(billingSubscriptions.id, subscriptionId));

    return ok({ checkoutUrl, subscriptionId });
  } catch (error) {
    return handleApiError(error);
  }
}
