import { handleApiError, ok } from "@/lib/api-utils";
import { getMercadoLivreStatus } from "@/lib/mercadolivre";

export async function GET() {
  try {
    const status = await getMercadoLivreStatus();
    return ok(status);
  } catch (error) {
    return handleApiError(error);
  }
}
