import { handleApiError, ok } from "@/lib/api-utils";
import { requireAdmin } from "@/lib/auth";
import { disconnectMercadoLivre } from "@/lib/mercadolivre";

export async function POST() {
  try {
    await requireAdmin();
    await disconnectMercadoLivre();
    return ok({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
