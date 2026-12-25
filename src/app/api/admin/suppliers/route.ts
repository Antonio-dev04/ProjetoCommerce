import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { listSuppliersFromDb } from "@/db/queries";
import { supplierReports, suppliers } from "@/db/schema";
import { handleApiError, newId, ok } from "@/lib/api-utils";
import { requireAdmin } from "@/lib/auth";
import {
  adminBulkImportSchema,
  adminSupplierUpsertSchema,
} from "@/lib/validation";

export async function GET() {
  try {
    await requireAdmin();
    const db = getDb();

    const [items, openRows] = await Promise.all([
      listSuppliersFromDb(new Set(), {
        includeSuspended: true,
        unmaskAll: true,
      }),
      db
        .select({
          supplierId: supplierReports.supplierId,
          total: sql<number>`count(*)::int`,
        })
        .from(supplierReports)
        .where(eq(supplierReports.status, "open"))
        .groupBy(supplierReports.supplierId),
    ]);

    const openReportsBySupplier: Record<string, number> = {};
    for (const row of openRows) {
      openReportsBySupplier[row.supplierId] = Number(row.total);
    }

    return ok({ items, openReportsBySupplier });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const raw = (await request.json()) as unknown;

    const items =
      raw && typeof raw === "object" && "items" in raw
        ? adminBulkImportSchema.parse(raw).items
        : [adminSupplierUpsertSchema.parse(raw)];

    const db = getDb();
    let created = 0;
    let updated = 0;

    for (const item of items) {
      let targetId = item.id;
      if (!targetId && item.cnpj) {
        const [existingByCnpj] = await db
          .select({ id: suppliers.id })
          .from(suppliers)
          .where(eq(suppliers.cnpj, item.cnpj))
          .limit(1);
        if (existingByCnpj) targetId = existingByCnpj.id;
      }

      const id = targetId ?? newId("sup");
      const [existingById] = await db
        .select({ id: suppliers.id })
        .from(suppliers)
        .where(eq(suppliers.id, id))
        .limit(1);

      if (existingById) {
        await db
          .update(suppliers)
          .set({
            name: item.name,
            cnpj: item.cnpj,
            cnpjVerified: item.cnpjVerified,
            city: item.city,
            state: item.state,
            hub: item.hub,
            categories: item.categories,
            tags: item.tags,
            moqBRL: item.moqBRL,
            moqUnits: item.moqUnits,
            issuesNFe: item.issuesNFe,
            shipsNationwide: item.shipsNationwide,
            avgDispatchDays: item.avgDispatchDays,
            whatsapp: item.whatsapp,
            websiteUrl: item.websiteUrl,
            instagramHandle: item.instagramHandle,
            priceTier: item.priceTier,
            description: item.description,
            status: item.status,
          })
          .where(eq(suppliers.id, id));
        updated++;
      } else {
        await db.insert(suppliers).values({
          id,
          name: item.name,
          cnpj: item.cnpj,
          cnpjVerified: item.cnpjVerified,
          city: item.city,
          state: item.state,
          hub: item.hub,
          categories: item.categories,
          tags: item.tags,
          moqBRL: item.moqBRL,
          moqUnits: item.moqUnits,
          issuesNFe: item.issuesNFe,
          shipsNationwide: item.shipsNationwide,
          avgDispatchDays: item.avgDispatchDays,
          whatsapp: item.whatsapp,
          websiteUrl: item.websiteUrl,
          instagramHandle: item.instagramHandle,
          priceTier: item.priceTier,
          description: item.description,
          status: item.status,
        });
        created++;
      }
    }

    return ok({ created, updated, total: items.length });
  } catch (error) {
    return handleApiError(error);
  }
}
