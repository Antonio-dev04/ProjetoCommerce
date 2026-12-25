import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { suppliers } from "@/db/schema";
import { AppError, handleApiError, ok } from "@/lib/api-utils";
import { requireAdmin } from "@/lib/auth";
import { adminSupplierPatchSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = adminSupplierPatchSchema.parse(await request.json());
    const db = getDb();

    const [existing] = await db
      .select({ id: suppliers.id })
      .from(suppliers)
      .where(eq(suppliers.id, id))
      .limit(1);

    if (!existing) {
      throw new AppError("Fornecedor não encontrado.", 404, "SUPPLIER_NOT_FOUND");
    }

    const patch: Partial<typeof suppliers.$inferInsert> = {};
    if (body.name !== undefined) patch.name = body.name;
    if (body.cnpj !== undefined) patch.cnpj = body.cnpj;
    if (body.cnpjVerified !== undefined) patch.cnpjVerified = body.cnpjVerified;
    if (body.city !== undefined) patch.city = body.city;
    if (body.state !== undefined) patch.state = body.state;
    if (body.hub !== undefined) patch.hub = body.hub;
    if (body.categories !== undefined) patch.categories = body.categories;
    if (body.tags !== undefined) patch.tags = body.tags;
    if (body.moqBRL !== undefined) patch.moqBRL = body.moqBRL;
    if (body.moqUnits !== undefined) patch.moqUnits = body.moqUnits;
    if (body.issuesNFe !== undefined) patch.issuesNFe = body.issuesNFe;
    if (body.shipsNationwide !== undefined)
      patch.shipsNationwide = body.shipsNationwide;
    if (body.avgDispatchDays !== undefined)
      patch.avgDispatchDays = body.avgDispatchDays;
    if (body.whatsapp !== undefined) patch.whatsapp = body.whatsapp;
    if (body.websiteUrl !== undefined) patch.websiteUrl = body.websiteUrl;
    if (body.instagramHandle !== undefined)
      patch.instagramHandle = body.instagramHandle;
    if (body.priceTier !== undefined) patch.priceTier = body.priceTier;
    if (body.description !== undefined) patch.description = body.description;
    if (body.status !== undefined) patch.status = body.status;

    const [updated] = await db
      .update(suppliers)
      .set(patch)
      .where(eq(suppliers.id, id))
      .returning();

    return ok({ supplier: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const db = getDb();

    const [deleted] = await db
      .delete(suppliers)
      .where(eq(suppliers.id, id))
      .returning({ id: suppliers.id });

    if (!deleted) {
      throw new AppError("Fornecedor não encontrado.", 404, "SUPPLIER_NOT_FOUND");
    }

    return ok({ deleted: true, id: deleted.id });
  } catch (error) {
    return handleApiError(error);
  }
}
