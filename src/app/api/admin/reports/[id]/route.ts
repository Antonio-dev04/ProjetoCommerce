import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { supplierReports, suppliers } from "@/db/schema";
import { AppError, handleApiError, ok } from "@/lib/api-utils";
import { requireAdmin } from "@/lib/auth";
import { adminReportPatchSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = adminReportPatchSchema.parse(await request.json());
    const db = getDb();

    const [existing] = await db
      .select()
      .from(supplierReports)
      .where(eq(supplierReports.id, id))
      .limit(1);

    if (!existing) {
      throw new AppError("Reporte não encontrado.", 404, "REPORT_NOT_FOUND");
    }

    const [updated] = await db
      .update(supplierReports)
      .set({ status: body.status })
      .where(eq(supplierReports.id, id))
      .returning();

    if (typeof body.suspendSupplier === "boolean") {
      await db
        .update(suppliers)
        .set({ status: body.suspendSupplier ? "suspended" : "active" })
        .where(eq(suppliers.id, existing.supplierId));
    }

    return ok({ report: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
