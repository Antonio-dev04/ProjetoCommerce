import {
  getProductByIdFromDb,
  getWorkspaceStateFromDb,
  listSuppliersFromDb,
} from "@/db/queries";
import { AppError, handleApiError, ok } from "@/lib/api-utils";
import { resolveWorkspaceContext } from "@/lib/auth";
import { matchSuppliersForProduct } from "@/lib/sourcing";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const product = await getProductByIdFromDb(id);
    if (!product) {
      throw new AppError("Produto não encontrado.", 404, "PRODUCT_NOT_FOUND");
    }

    const ctx = await resolveWorkspaceContext();
    const unlockedSet = ctx.authenticated
      ? new Set((await getWorkspaceStateFromDb(ctx.workspace.id)).unlockedSupplierIds)
      : new Set<string>();
    const allSuppliers = await listSuppliersFromDb(unlockedSet, {
      anonymize: !ctx.authenticated,
    });
    const matchedSuppliers = matchSuppliersForProduct(product, allSuppliers);

    return ok({
      product,
      matchedSuppliers,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
