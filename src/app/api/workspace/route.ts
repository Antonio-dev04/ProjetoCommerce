import { getWorkspaceStateFromDb } from "@/db/queries";
import { handleApiError, ok } from "@/lib/api-utils";
import { getCurrentSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return ok({
        authenticated: false,
        user: null,
        workspace: null,
        unlockQuota: 30,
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
