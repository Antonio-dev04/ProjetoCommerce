import { listFeeRulesFromDb } from "@/db/queries";
import { handleApiError, ok } from "@/lib/api-utils";
import { calculateMargin, MARKETPLACE_FEE_RULES } from "@/lib/margin-engine";
import { marginInputSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = marginInputSchema.parse(body);
    let feeRules = MARKETPLACE_FEE_RULES;
    try {
      feeRules = await listFeeRulesFromDb();
    } catch {
      // Fallback to static rules if DB is unavailable
    }
    const result = calculateMargin(input, feeRules);
    return ok({ input, result });
  } catch (error) {
    return handleApiError(error);
  }
}
