import {
  getWorkspaceStateFromDb,
  listSuppliersFromDb,
} from "@/db/queries";
import { handleApiError, ok } from "@/lib/api-utils";
import { resolveWorkspaceContext } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim().toLowerCase();
    const category = searchParams.get("category") ?? "";
    const stateFilter = (searchParams.get("state") ?? "").trim().toUpperCase();
    const nfeOnly = searchParams.get("nfe") === "true";
    const maxMoq = searchParams.get("maxMoq");

    const ctx = await resolveWorkspaceContext();
    const wsState = await getWorkspaceStateFromDb(ctx.workspace.id);
    const unlockedSet = new Set(wsState.unlockedSupplierIds);

    let items = await listSuppliersFromDb(unlockedSet);

    if (q) {
      items = items.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.hub.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.tags.some((t) => t.toLowerCase().includes(q)) ||
          s.description.toLowerCase().includes(q),
      );
    }

    if (category && category !== "all") {
      items = items.filter((s) =>
        s.categories.includes(category as (typeof s.categories)[number]),
      );
    }

    if (stateFilter && stateFilter !== "ALL") {
      items = items.filter((s) => s.state.toUpperCase() === stateFilter);
    }

    if (nfeOnly) {
      items = items.filter((s) => s.issuesNFe);
    }

    if (maxMoq) {
      const limit = Number(maxMoq);
      if (Number.isFinite(limit) && limit >= 0) {
        items = items.filter((s) => s.moqBRL <= limit);
      }
    }

    return ok({
      items,
      total: items.length,
      unlockedCount: wsState.unlockedSupplierIds.length,
      unlockQuota: ctx.workspace.monthlyUnlockQuota,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
