import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users, workspaces } from "@/db/schema";
import { AppError, handleApiError, newId, ok } from "@/lib/api-utils";
import { createSession, hashPassword, setSessionCookie } from "@/lib/auth";
import { DEFAULT_SIGNUP_PLAN, PLAN_UNLOCK_QUOTAS } from "@/lib/plans";
import { registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data = registerSchema.parse(body);

    const db = getDb();
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);

    if (existing) {
      throw new AppError(
        "Já existe uma conta cadastrada com este e-mail.",
        409,
        "EMAIL_ALREADY_EXISTS",
      );
    }

    const workspaceId = newId("ws");
    const userId = newId("usr");
    const slugBase = data.email
      .split("@")[0]
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    const workspaceSlug = `${slugBase}-${workspaceId.slice(-6)}`;
    const workspaceName = data.workspaceName ?? `Loja de ${data.name}`;

    const defaultQuota = PLAN_UNLOCK_QUOTAS[DEFAULT_SIGNUP_PLAN];

    await db.transaction(async (tx) => {
      await tx.insert(workspaces).values({
        id: workspaceId,
        name: workspaceName,
        slug: workspaceSlug,
        plan: DEFAULT_SIGNUP_PLAN,
        monthlyUnlockQuota: defaultQuota,
        defaultTaxRegime: "simples",
        defaultTaxRatePct: 6,
      });

      await tx.insert(users).values({
        id: userId,
        email: data.email,
        passwordHash: hashPassword(data.password),
        name: data.name,
        role: "owner",
        workspaceId,
      });
    });

    const { rawToken, expiresAt } = await createSession(userId, workspaceId);
    await setSessionCookie(rawToken, expiresAt);

    return ok(
      {
        user: { id: userId, email: data.email, name: data.name, role: "owner" },
        workspace: {
          id: workspaceId,
          name: workspaceName,
          slug: workspaceSlug,
          plan: DEFAULT_SIGNUP_PLAN,
          monthlyUnlockQuota: defaultQuota,
          defaultTaxRegime: "simples",
          defaultTaxRatePct: 6,
        },
      },
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
