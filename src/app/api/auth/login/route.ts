import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users, workspaces } from "@/db/schema";
import { AppError, handleApiError, ok } from "@/lib/api-utils";
import { createSession, setSessionCookie, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data = loginSchema.parse(body);

    const db = getDb();
    const rows = await db
      .select({
        userId: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        passwordHash: users.passwordHash,
        workspaceId: workspaces.id,
        workspaceName: workspaces.name,
        workspaceSlug: workspaces.slug,
        plan: workspaces.plan,
        monthlyUnlockQuota: workspaces.monthlyUnlockQuota,
        defaultTaxRegime: workspaces.defaultTaxRegime,
        defaultTaxRatePct: workspaces.defaultTaxRatePct,
      })
      .from(users)
      .innerJoin(workspaces, eq(users.workspaceId, workspaces.id))
      .where(eq(users.email, data.email))
      .limit(1);

    const row = rows[0];
    if (!row || !verifyPassword(data.password, row.passwordHash)) {
      throw new AppError(
        "E-mail ou senha inválidos.",
        401,
        "INVALID_CREDENTIALS",
      );
    }

    const { rawToken, expiresAt } = await createSession(
      row.userId,
      row.workspaceId,
    );
    await setSessionCookie(rawToken, expiresAt);

    return ok({
      user: {
        id: row.userId,
        email: row.email,
        name: row.name,
        role: row.role,
      },
      workspace: {
        id: row.workspaceId,
        name: row.workspaceName,
        slug: row.workspaceSlug,
        plan: row.plan,
        monthlyUnlockQuota: row.monthlyUnlockQuota,
        defaultTaxRegime: row.defaultTaxRegime,
        defaultTaxRatePct: row.defaultTaxRatePct,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
