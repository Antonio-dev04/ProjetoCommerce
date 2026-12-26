import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { userAlerts } from "@/db/schema";
import { handleApiError, ok } from "@/lib/api-utils";
import { requireSession } from "@/lib/auth";

const patchAlertSchema = z.object({
  id: z.string().trim().min(1).optional(),
});

export async function GET() {
  try {
    const ctx = await requireSession();
    const db = getDb();

    const items = await db
      .select()
      .from(userAlerts)
      .where(eq(userAlerts.workspaceId, ctx.workspace.id))
      .orderBy(desc(userAlerts.createdAt))
      .limit(20);

    const unreadCount = items.filter((a) => !a.read).length;

    return ok({
      items: items.map((a) => ({
        ...a,
        createdAt: a.createdAt.toLocaleDateString("pt-BR"),
      })),
      unreadCount,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireSession();
    const body = patchAlertSchema.parse(await request.json().catch(() => ({})));
    const db = getDb();

    if (body.id) {
      await db
        .update(userAlerts)
        .set({ read: true })
        .where(
          and(
            eq(userAlerts.id, body.id),
            eq(userAlerts.workspaceId, ctx.workspace.id),
          ),
        );
    } else {
      await db
        .update(userAlerts)
        .set({ read: true })
        .where(eq(userAlerts.workspaceId, ctx.workspace.id));
    }

    return ok({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
