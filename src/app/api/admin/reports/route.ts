import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { supplierReports, supplierReviews, suppliers } from "@/db/schema";
import { handleApiError, ok } from "@/lib/api-utils";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin();
    const db = getDb();

    const [reportRows, reviewRows] = await Promise.all([
      db
        .select({
          id: supplierReports.id,
          supplierId: supplierReports.supplierId,
          supplierName: suppliers.name,
          supplierStatus: suppliers.status,
          reporterName: supplierReports.reporterName,
          reason: supplierReports.reason,
          details: supplierReports.details,
          status: supplierReports.status,
          createdAt: supplierReports.createdAt,
        })
        .from(supplierReports)
        .leftJoin(suppliers, eq(supplierReports.supplierId, suppliers.id))
        .orderBy(desc(supplierReports.createdAt)),
      db
        .select({
          id: supplierReviews.id,
          supplierId: supplierReviews.supplierId,
          supplierName: suppliers.name,
          authorName: supplierReviews.authorName,
          authorPlan: supplierReviews.authorPlan,
          rating: supplierReviews.rating,
          comment: supplierReviews.comment,
          status: supplierReviews.status,
          createdAtLabel: supplierReviews.createdAtLabel,
        })
        .from(supplierReviews)
        .leftJoin(suppliers, eq(supplierReviews.supplierId, suppliers.id))
        .orderBy(desc(supplierReviews.createdAt)),
    ]);

    return ok({
      reports: reportRows.map((r) => ({
        ...r,
        supplierName: r.supplierName ?? r.supplierId,
        supplierStatus: r.supplierStatus ?? "active",
        createdAt: r.createdAt.toLocaleDateString("pt-BR"),
      })),
      reviews: reviewRows.map((rev) => ({
        ...rev,
        supplierName: rev.supplierName ?? rev.supplierId,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
