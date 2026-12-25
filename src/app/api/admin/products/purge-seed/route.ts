import { inArray } from "drizzle-orm";
import { SEED_PRODUCTS } from "@/data/seed";
import { getDb } from "@/db";
import { canonicalProducts } from "@/db/schema";
import { handleApiError, ok } from "@/lib/api-utils";
import { requireAdmin } from "@/lib/auth";

export async function POST() {
  try {
    await requireAdmin();
    const seedIds = SEED_PRODUCTS.map((p) => p.id);
    if (seedIds.length === 0) {
      return ok({ removed: 0 });
    }

    const db = getDb();
    const deleted = await db
      .delete(canonicalProducts)
      .where(inArray(canonicalProducts.id, seedIds))
      .returning({ id: canonicalProducts.id });

    return ok({ removed: deleted.length });
  } catch (error) {
    return handleApiError(error);
  }
}
