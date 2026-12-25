import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { supplierReviews } from "@/db/schema";
import { AppError, handleApiError, ok } from "@/lib/api-utils";
import { requireAdmin } from "@/lib/auth";
import { adminReviewPatchSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = adminReviewPatchSchema.parse(await request.json());
    const db = getDb();

    const [updated] = await db
      .update(supplierReviews)
      .set({ status: body.status })
      .where(eq(supplierReviews.id, id))
      .returning();

    if (!updated) {
      throw new AppError("Avaliação não encontrada.", 404, "REVIEW_NOT_FOUND");
    }

    return ok({ review: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
