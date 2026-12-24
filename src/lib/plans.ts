export type WorkspacePlan = "free" | "starter" | "pro" | "scale";

export const PLAN_UNLOCK_QUOTAS: Record<WorkspacePlan, number> = {
  free: 3,
  starter: 15,
  pro: 30,
  scale: 100,
};

export const DEFAULT_SIGNUP_PLAN: WorkspacePlan = "free";

export function getPlanUnlockQuota(plan: string): number {
  return PLAN_UNLOCK_QUOTAS[plan as WorkspacePlan] ?? PLAN_UNLOCK_QUOTAS.free;
}
