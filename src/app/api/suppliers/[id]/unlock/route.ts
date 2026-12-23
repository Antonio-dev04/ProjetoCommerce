import { and, count, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { supplierContactUnlocks, suppliers } from "@/db/schema";
import {
  AppError,
  getCurrentMonthKey,
  handleApiError,
  newId,
  ok,
} from "@/lib/api-utils";
import { resolveWorkspaceContext } from "@/lib/auth";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: supplierId } = await context.params;
    const ctx = await resolveWorkspaceContext();
    const db = getDb();

    const [supplier] = await db
      .select()
      .from(suppliers)
      .where(eq(suppliers.id, supplierId))
      .limit(1);

    if (!supplier) {
      throw new AppError(
        "Fornecedor não encontrado.",
        404,
        "SUPPLIER_NOT_FOUND",
      );
    }

    const monthKey = getCurrentMonthKey();

    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: supplierContactUnlocks.id })
        .from(supplierContactUnlocks)
        .where(
          and(
            eq(supplierContactUnlocks.workspaceId, ctx.workspace.id),
            eq(supplierContactUnlocks.supplierId, supplierId),
          ),
        )
        .limit(1);

      if (existing) {
        return { alreadyUnlocked: true };
      }

      const [usage] = await tx
        .select({ total: count() })
        .from(supplierContactUnlocks)
        .where(
          and(
            eq(supplierContactUnlocks.workspaceId, ctx.workspace.id),
            eq(supplierContactUnlocks.monthKey, monthKey),
          ),
        );

      const used = Number(usage?.total ?? 0);
      if (used >= ctx.workspace.monthlyUnlockQuota) {
        throw new AppError(
          "Cota mensal de desbloqueio de contatos atingida.",
          403,
          "UNLOCK_QUOTA_EXCEEDED",
        );
      }

      await tx.insert(supplierContactUnlocks).values({
        id: newId("unl"),
        workspaceId: ctx.workspace.id,
        supplierId,
        monthKey,
      });

      return { alreadyUnlocked: false };
    });

    return ok({
      unlocked: true,
      alreadyUnlocked: result.alreadyUnlocked,
      supplierId,
      contact: {
        whatsapp: supplier.whatsapp,
        websiteUrl: supplier.websiteUrl,
        instagramHandle: supplier.instagramHandle,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
