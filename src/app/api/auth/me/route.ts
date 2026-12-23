import { handleApiError, ok } from "@/lib/api-utils";
import { resolveWorkspaceContext } from "@/lib/auth";

export async function GET() {
  try {
    const context = await resolveWorkspaceContext();
    return ok(context);
  } catch (error) {
    return handleApiError(error);
  }
}
