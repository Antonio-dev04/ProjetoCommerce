import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { marginSimulations } from "@/db/schema";
import { handleApiError, ok } from "@/lib/api-utils";
import { resolveWorkspaceContext } from "@/lib/auth";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const ctx = await resolveWorkspaceContext();
    const db = getDb();

    await db
      .delete(marginSimulations)
      .where(
        and(
          eq(marginSimulations.workspaceId, ctx.workspace.id),
          eq(marginSimulations.id, id),
        ),
      );

    return ok({ ok: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
