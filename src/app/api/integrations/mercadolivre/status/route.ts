import { handleApiError, ok } from "@/lib/api-utils";
import { getCurrentSession } from "@/lib/auth";
import { getMercadoLivreStatus } from "@/lib/mercadolivre";

export async function GET() {
  try {
    const [session, status] = await Promise.all([
      getCurrentSession(),
      getMercadoLivreStatus(),
    ]);

    if (!session) {
      return ok({
        configured: status.configured,
        connected: status.connected,
      });
    }

    return ok(status);
  } catch (error) {
    return handleApiError(error);
  }
}
