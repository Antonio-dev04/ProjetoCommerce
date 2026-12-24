import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { getWorkspaceStateFromDb } from "@/db/queries";
import { canonicalProducts, watchlistItems } from "@/db/schema";
import {
  AppError,
  formatPtBrDate,
  handleApiError,
  newId,
  ok,
} from "@/lib/api-utils";
import { getCurrentSession, requireSession } from "@/lib/auth";
import { watchlistCreateSchema } from "@/lib/validation";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return ok({ items: [] });
    }
    const state = await getWorkspaceStateFromDb(session.workspace.id);
    return ok({ items: state.watchlist });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireSession();
    const body = await request.json();
    const data = watchlistCreateSchema.parse(body);

    const db = getDb();
    const [product] = await db
      .select({
        id: canonicalProducts.id,
        estimatedWholesaleCost: canonicalProducts.estimatedWholesaleCost,
      })
      .from(canonicalProducts)
      .where(eq(canonicalProducts.id, data.productId))
      .limit(1);

    if (!product) {
      throw new AppError("Produto não encontrado.", 404, "PRODUCT_NOT_FOUND");
    }

    const addedAtLabel = formatPtBrDate();
    const targetBuyCost = data.targetBuyCost ?? product.estimatedWholesaleCost;
    const alertDropPct = data.alertDropPct ?? 5;
    const notes = data.notes ?? "";

    await db
      .insert(watchlistItems)
      .values({
        id: newId("wl"),
        workspaceId: ctx.workspace.id,
        productId: data.productId,
        targetBuyCost,
        alertDropPct,
        notes,
        addedAtLabel,
      })
      .onConflictDoUpdate({
        target: [watchlistItems.workspaceId, watchlistItems.productId],
        set: {
          targetBuyCost,
          alertDropPct,
          notes,
        },
      });

    return ok(
      {
        item: {
          productId: data.productId,
          addedAt: addedAtLabel,
          targetBuyCost,
          alertDropPct,
          notes,
        },
      },
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
