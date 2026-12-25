import { and, count, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { supplierReports, suppliers } from "@/db/schema";
import { AppError, handleApiError, newId, ok } from "@/lib/api-utils";
import { requireSession } from "@/lib/auth";
import { createSupplierReportSchema } from "@/lib/validation";

const AUTO_SUSPEND_THRESHOLD = 3;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: supplierId } = await context.params;
    const ctx = await requireSession();
    const body = createSupplierReportSchema.parse(await request.json());
    const db = getDb();

    const [supplier] = await db
      .select({ id: suppliers.id, name: suppliers.name })
      .from(suppliers)
      .where(eq(suppliers.id, supplierId))
      .limit(1);

    if (!supplier) {
      throw new AppError("Fornecedor não encontrado.", 404, "SUPPLIER_NOT_FOUND");
    }

    const reportId = newId("rep");
    await db.insert(supplierReports).values({
      id: reportId,
      supplierId,
      workspaceId: ctx.workspace.id,
      userId: ctx.user.id,
      reporterName: ctx.user.name,
      reason: body.reason,
      details: body.details,
      status: "open",
    });

    const [openCountRow] = await db
      .select({ total: count() })
      .from(supplierReports)
      .where(
        and(
          eq(supplierReports.supplierId, supplierId),
          eq(supplierReports.status, "open"),
        ),
      );

    const openReportCount = Number(openCountRow?.total ?? 0);
    let autoSuspended = false;

    if (openReportCount >= AUTO_SUSPEND_THRESHOLD) {
      await db
        .update(suppliers)
        .set({ status: "suspended" })
        .where(eq(suppliers.id, supplierId));
      autoSuspended = true;
    }

    return ok({
      report: {
        id: reportId,
        supplierId,
        reason: body.reason,
        details: body.details,
        status: "open",
      },
      openReportCount,
      autoSuspended,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
