import { getWorkspaceStateFromDb } from "@/db/queries";
import { handleApiError, ok } from "@/lib/api-utils";
import { resolveWorkspaceContext } from "@/lib/auth";

export async function GET() {
  try {
    const ctx = await resolveWorkspaceContext();
    const state = await getWorkspaceStateFromDb(ctx.workspace.id);

    return ok({
      authenticated: ctx.authenticated,
      user: ctx.user,
      workspace: ctx.workspace,
      unlockQuota: ctx.workspace.monthlyUnlockQuota,
      defaultTaxRegime: ctx.workspace.defaultTaxRegime,
      defaultTaxRatePct: ctx.workspace.defaultTaxRatePct,
      watchlist: state.watchlist,
      simulations: state.simulations,
      unlockedSupplierIds: state.unlockedSupplierIds,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
