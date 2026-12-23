import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { workspaces } from "@/db/schema";
import { handleApiError, ok } from "@/lib/api-utils";
import { resolveWorkspaceContext } from "@/lib/auth";
import { workspacePreferencesSchema } from "@/lib/validation";

export async function PATCH(request: Request) {
  try {
    const ctx = await resolveWorkspaceContext();
    const body = await request.json();
    const data = workspacePreferencesSchema.parse(body);

    const db = getDb();
    await db
      .update(workspaces)
      .set({
        defaultTaxRegime: data.defaultTaxRegime,
        defaultTaxRatePct: data.defaultTaxRatePct,
        updatedAt: new Date(),
      })
      .where(eq(workspaces.id, ctx.workspace.id));

    return ok({
      defaultTaxRegime: data.defaultTaxRegime,
      defaultTaxRatePct: data.defaultTaxRatePct,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
