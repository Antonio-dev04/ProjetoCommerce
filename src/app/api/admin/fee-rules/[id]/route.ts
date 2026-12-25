import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { marketplaceFeeRules } from "@/db/schema";
import { AppError, handleApiError, ok } from "@/lib/api-utils";
import { requireAdmin } from "@/lib/auth";
import { adminFeeRulePatchSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = adminFeeRulePatchSchema.parse(await request.json());
    const db = getDb();

    const [existing] = await db
      .select()
      .from(marketplaceFeeRules)
      .where(eq(marketplaceFeeRules.id, id))
      .limit(1);

    if (!existing) {
      throw new AppError("Regra de taxa não encontrada.", 404, "RULE_NOT_FOUND");
    }

    const [updated] = await db
      .update(marketplaceFeeRules)
      .set({
        version: body.version ?? existing.version,
        effectiveFrom: body.effectiveFrom ?? existing.effectiveFrom,
        defaultShippingBRL:
          body.defaultShippingBRL ?? existing.defaultShippingBRL,
        commissionCapBRL:
          body.commissionCapBRL !== undefined
            ? body.commissionCapBRL
            : existing.commissionCapBRL,
        minCommissionBRL:
          body.minCommissionBRL !== undefined
            ? body.minCommissionBRL
            : existing.minCommissionBRL,
        categoryCommissions:
          body.categoryCommissions ?? existing.categoryCommissions,
        updatedAt: new Date(),
      })
      .where(eq(marketplaceFeeRules.id, id))
      .returning();

    return ok({ rule: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
