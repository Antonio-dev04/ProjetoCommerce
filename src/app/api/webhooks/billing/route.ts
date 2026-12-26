import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { billingSubscriptions } from "@/db/schema";
import { handleApiError, ok } from "@/lib/api-utils";
import {
  activateWorkspacePlan,
  fetchMercadoPagoPayment,
} from "@/lib/billing";
import type { PaidWorkspacePlan } from "@/lib/plans";

export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    const body = (await request.json().catch(() => ({}))) as {
      type?: string;
      topic?: string;
      data?: { id?: string | number };
    };

    const topic = body.type ?? body.topic ?? url.searchParams.get("topic");
    const paymentId =
      body.data?.id !== undefined
        ? String(body.data.id)
        : url.searchParams.get("id");

    if (topic === "payment" && paymentId) {
      const payment = await fetchMercadoPagoPayment(paymentId);
      if (payment && payment.status === "approved" && payment.externalReference) {
        const [workspaceId, plan, subscriptionId] =
          payment.externalReference.split(":");
        if (
          workspaceId &&
          (plan === "starter" || plan === "pro" || plan === "scale") &&
          subscriptionId
        ) {
          const db = getDb();
          await db
            .update(billingSubscriptions)
            .set({
              status: "active",
              externalId: payment.id,
              updatedAt: new Date(),
            })
            .where(eq(billingSubscriptions.id, subscriptionId));

          await activateWorkspacePlan(workspaceId, plan as PaidWorkspacePlan);
        }
      }
    }

    return ok({ received: true });
  } catch (error) {
    return handleApiError(error);
  }
}
