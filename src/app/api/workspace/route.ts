import { getWorkspaceStateFromDb } from "@/db/queries";
import { handleApiError, ok } from "@/lib/api-utils";
import { getCurrentSession } from "@/lib/auth";
import { PLAN_UNLOCK_QUOTAS } from "@/lib/plans";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return ok({
        authenticated: false,
        user: null,
        workspace: null,
        unlockQuota: PLAN_UNLOCK_QUOTAS.free,
        defaultTaxRegime: "simples",
        defaultTaxRatePct: 6,
        watchlist: [],
        simulations: [],
        unlockedSupplierIds: [],
      });
    }

    const state = await getWorkspaceStateFromDb(session.workspace.id);

    return ok({
      authenticated: true,
      user: session.user,
      workspace: session.workspace,
      unlockQuota: session.workspace.monthlyUnlockQuota,
      defaultTaxRegime: session.workspace.defaultTaxRegime,
      defaultTaxRatePct: session.workspace.defaultTaxRatePct,
      watchlist: state.watchlist,
      simulations: state.simulations,
      unlockedSupplierIds: state.unlockedSupplierIds,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
