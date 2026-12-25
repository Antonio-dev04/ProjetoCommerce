import {
  getWorkspaceStateFromDb,
  listSuppliersFromDb,
  searchSupplierIdsByTrgm,
} from "@/db/queries";
import { handleApiError, ok } from "@/lib/api-utils";
import { resolveWorkspaceContext } from "@/lib/auth";
import { getSupplierAverageRating } from "@/lib/sourcing";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim().toLowerCase();
    const category = searchParams.get("category") ?? "";
    const stateFilter = (searchParams.get("state") ?? "").trim().toUpperCase();
    const nfeOnly = searchParams.get("nfe") === "true";
    const maxMoq = searchParams.get("maxMoq");
    const minRatingRaw = searchParams.get("minRating");

    const ctx = await resolveWorkspaceContext();
    const unlockedSet = ctx.authenticated
      ? new Set((await getWorkspaceStateFromDb(ctx.workspace.id)).unlockedSupplierIds)
      : new Set<string>();

    let items = await listSuppliersFromDb(unlockedSet, {
      anonymize: !ctx.authenticated,
    });

    if (q) {
      const trgmIds = await searchSupplierIdsByTrgm(q);
      if (trgmIds !== null) {
        const idSet = new Set(trgmIds);
        items = items.filter(
          (s) =>
            idSet.has(s.id) ||
            s.tags.some((t) => t.toLowerCase().includes(q)),
        );
      } else {
        items = items.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.hub.toLowerCase().includes(q) ||
            s.city.toLowerCase().includes(q) ||
            s.tags.some((t) => t.toLowerCase().includes(q)) ||
            s.description.toLowerCase().includes(q),
        );
      }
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

    if (minRatingRaw) {
      const minRating = Number(minRatingRaw);
      if (Number.isFinite(minRating) && minRating > 0) {
        items = items.filter((s) => getSupplierAverageRating(s) >= minRating);
      }
    }

    return ok({
      items,
      total: items.length,
      unlockedCount: unlockedSet.size,
      unlockQuota: ctx.workspace.monthlyUnlockQuota,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
