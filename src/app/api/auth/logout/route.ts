import { handleApiError, ok } from "@/lib/api-utils";
import { deleteSessionByCookie } from "@/lib/auth";

export async function POST() {
  try {
    await deleteSessionByCookie();
    return ok({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
