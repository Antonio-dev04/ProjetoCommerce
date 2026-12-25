import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/db";
import { sessions, users, workspaces } from "@/db/schema";
import { AppError, newId } from "@/lib/api-utils";
import type { TaxRegime } from "@/types/commerce";

export const SESSION_COOKIE_NAME = "pc_session";
export const DEMO_WORKSPACE_ID = "ws-demo";
const SESSION_TTL_DAYS = 30;

export interface AuthSession {
  sessionId: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
  workspace: {
    id: string;
    name: string;
    slug: string;
    plan: "free" | "starter" | "pro" | "scale";
    monthlyUnlockQuota: number;
    defaultTaxRegime: TaxRegime;
    defaultTaxRatePct: number;
  };
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string, workspaceId: string) {
  const db = getDb();
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  const id = newId("ses");

  await db.insert(sessions).values({
    id,
    tokenHash,
    userId,
    workspaceId,
    expiresAt,
  });

  return { rawToken, expiresAt };
}

export async function setSessionCookie(rawToken: string, expiresAt: Date) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function deleteSessionByCookie() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const db = getDb();
    await db
      .delete(sessions)
      .where(eq(sessions.tokenHash, hashSessionToken(rawToken)));
  }
  await clearSessionCookie();
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const db = getDb();
  const tokenHash = hashSessionToken(rawToken);
  const now = new Date();

  const rows = await db
    .select({
      sessionId: sessions.id,
      userId: users.id,
      email: users.email,
      userName: users.name,
      role: users.role,
      workspaceId: workspaces.id,
      workspaceName: workspaces.name,
      workspaceSlug: workspaces.slug,
      plan: workspaces.plan,
      monthlyUnlockQuota: workspaces.monthlyUnlockQuota,
      defaultTaxRegime: workspaces.defaultTaxRegime,
      defaultTaxRatePct: workspaces.defaultTaxRatePct,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .innerJoin(workspaces, eq(sessions.workspaceId, workspaces.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    sessionId: row.sessionId,
    user: {
      id: row.userId,
      email: row.email,
      name: row.userName,
      role: row.role,
    },
    workspace: {
      id: row.workspaceId,
      name: row.workspaceName,
      slug: row.workspaceSlug,
      plan: row.plan as AuthSession["workspace"]["plan"],
      monthlyUnlockQuota: row.monthlyUnlockQuota,
      defaultTaxRegime: row.defaultTaxRegime as TaxRegime,
      defaultTaxRatePct: row.defaultTaxRatePct,
    },
  };
}

export async function requireSession(): Promise<AuthSession> {
  const session = await getCurrentSession();
  if (!session) {
    throw new AppError("Autenticação necessária.", 401, "UNAUTHORIZED");
  }
  return session;
}

/**
 * Returns the authenticated workspace or falls back to the seeded demo workspace
 * so the MVP dashboard remains interactive immediately on first visit.
 */
export async function resolveWorkspaceContext() {
  const session = await getCurrentSession();
  if (session) {
    return {
      authenticated: true,
      user: session.user,
      workspace: session.workspace,
    };
  }

  const db = getDb();
  const [demo] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.id, DEMO_WORKSPACE_ID))
    .limit(1);

  if (!demo) {
    throw new AppError(
      "Workspace inicial não encontrado. Execute o seed do banco.",
      500,
      "MISSING_DEMO_WORKSPACE",
    );
  }

  return {
    authenticated: false,
    user: null,
    workspace: {
      id: demo.id,
      name: demo.name,
      slug: demo.slug,
      plan: demo.plan as AuthSession["workspace"]["plan"],
      monthlyUnlockQuota: demo.monthlyUnlockQuota,
      defaultTaxRegime: demo.defaultTaxRegime as TaxRegime,
      defaultTaxRatePct: demo.defaultTaxRatePct,
    },
  };
}

export async function requireAdmin(): Promise<AuthSession> {
  const session = await getCurrentSession();
  if (!session) {
    throw new AppError(
      "Faça login para acessar o painel administrativo.",
      401,
      "AUTH_REQUIRED",
    );
  }
  if (session.user.role !== "admin" && session.user.role !== "owner") {
    throw new AppError(
      "Acesso restrito a administradores.",
      403,
      "ADMIN_REQUIRED",
    );
  }
  return session;
}
