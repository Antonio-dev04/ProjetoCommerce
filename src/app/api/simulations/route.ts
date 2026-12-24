import { getDb } from "@/db";
import { getWorkspaceStateFromDb } from "@/db/queries";
import { marginSimulations } from "@/db/schema";
import {
  formatPtBrDateTime,
  handleApiError,
  newId,
  ok,
} from "@/lib/api-utils";
import { getCurrentSession, requireSession } from "@/lib/auth";
import { calculateMargin } from "@/lib/margin-engine";
import { createSimulationSchema } from "@/lib/validation";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return ok({ items: [] });
    }
    const state = await getWorkspaceStateFromDb(session.workspace.id);
    return ok({ items: state.simulations });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireSession();
    const body = await request.json();
    const data = createSimulationSchema.parse(body);

    // Always recalculate result server-side to guarantee data integrity.
    const result = calculateMargin(data.input);
    const id = newId("sim");
    const createdAtLabel = formatPtBrDateTime();

    const db = getDb();
    await db.insert(marginSimulations).values({
      id,
      workspaceId: ctx.workspace.id,
      productId: data.productId ?? null,
      productName: data.productName,
      input: data.input,
      result,
      createdAtLabel,
    });

    return ok(
      {
        simulation: {
          id,
          createdAt: createdAtLabel,
          ...(data.productId ? { productId: data.productId } : {}),
          productName: data.productName,
          input: data.input,
          result,
        },
      },
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
