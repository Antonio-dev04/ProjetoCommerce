import { listFeeRulesFromDb } from "@/db/queries";
import { handleApiError, ok } from "@/lib/api-utils";

export async function GET() {
  try {
    const rules = await listFeeRulesFromDb();
    return ok({ rules });
  } catch (error) {
    return handleApiError(error);
  }
}
