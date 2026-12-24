import { handleApiError, ok } from "@/lib/api-utils";
import { syncMercadoLivreRadar } from "@/lib/mercadolivre";

export async function POST(request: Request) {
  try {
    let limit = 2;
    try {
      const body = (await request.json()) as { trendsPerCategory?: number };
      if (
        typeof body?.trendsPerCategory === "number" &&
        Number.isFinite(body.trendsPerCategory)
      ) {
        limit = Math.min(5, Math.max(1, Math.round(body.trendsPerCategory)));
      }
    } catch {
      // Allow empty POST body
    }

    const result = await syncMercadoLivreRadar(limit);
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
