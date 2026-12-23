import { handleApiError, ok } from "@/lib/api-utils";
import { calculateMargin } from "@/lib/margin-engine";
import { marginInputSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = marginInputSchema.parse(body);
    const result = calculateMargin(input);
    return ok({ input, result });
  } catch (error) {
    return handleApiError(error);
  }
}
