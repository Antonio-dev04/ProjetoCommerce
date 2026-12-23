import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { supplierReviews, suppliers } from "@/db/schema";
import {
  AppError,
  formatPtBrDate,
  handleApiError,
  newId,
  ok,
} from "@/lib/api-utils";
import { resolveWorkspaceContext } from "@/lib/auth";
import { createReviewSchema } from "@/lib/validation";

const PLAN_LABELS = {
  free: "Starter",
  starter: "Starter",
  pro: "Pro",
  scale: "Scale",
} as const;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: supplierId } = await context.params;
    const body = await request.json();
    const data = createReviewSchema.parse(body);

    const ctx = await resolveWorkspaceContext();
    const db = getDb();

    const [supplier] = await db
      .select({ id: suppliers.id })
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

    const id = newId("rev");
    const createdAtLabel = formatPtBrDate();
    const authorName = data.authorName ?? ctx.user?.name ?? "Lojista Verificado";
    const authorPlan = PLAN_LABELS[ctx.workspace.plan] ?? "Starter";
    const qualityScore = data.qualityScore ?? data.rating;
    const deliveryScore = data.deliveryScore ?? data.rating;

    await db.insert(supplierReviews).values({
      id,
      supplierId,
      userId: ctx.user?.id ?? null,
      authorName,
      authorPlan,
      rating: data.rating,
      qualityScore,
      deliveryScore,
      comment: data.comment,
      verifiedPurchase: Boolean(ctx.user),
      status: "published",
      createdAtLabel,
    });

    return ok(
      {
        review: {
          id,
          authorName,
          authorPlan,
          createdAt: createdAtLabel,
          rating: data.rating,
          qualityScore,
          deliveryScore,
          comment: data.comment,
          verifiedPurchase: Boolean(ctx.user),
        },
      },
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
