import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { watchlistItems } from "@/db/schema";
import { AppError, handleApiError, ok } from "@/lib/api-utils";
import { resolveWorkspaceContext } from "@/lib/auth";
import { watchlistPatchSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ productId: string }> },
) {
  try {
    const { productId } = await context.params;
    const ctx = await resolveWorkspaceContext();
    const body = await request.json();
    const data = watchlistPatchSchema.parse(body);

    const db = getDb();
    const [updated] = await db
      .update(watchlistItems)
      .set({
        ...(data.targetBuyCost !== undefined
          ? { targetBuyCost: data.targetBuyCost }
          : {}),
        ...(data.alertDropPct !== undefined
          ? { alertDropPct: data.alertDropPct }
          : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
      })
      .where(
        and(
          eq(watchlistItems.workspaceId, ctx.workspace.id),
          eq(watchlistItems.productId, productId),
        ),
      )
      .returning();

    if (!updated) {
      throw new AppError(
        "Item da watchlist não encontrado.",
        404,
        "WATCHLIST_ITEM_NOT_FOUND",
      );
    }

    return ok({
      item: {
        productId: updated.productId,
        addedAt: updated.addedAtLabel,
        targetBuyCost: updated.targetBuyCost,
        alertDropPct: updated.alertDropPct,
        notes: updated.notes,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ productId: string }> },
) {
  try {
    const { productId } = await context.params;
    const ctx = await resolveWorkspaceContext();
    const db = getDb();

    await db
      .delete(watchlistItems)
      .where(
        and(
          eq(watchlistItems.workspaceId, ctx.workspace.id),
          eq(watchlistItems.productId, productId),
        ),
      );

    return ok({ ok: true, productId });
  } catch (error) {
    return handleApiError(error);
  }
}
