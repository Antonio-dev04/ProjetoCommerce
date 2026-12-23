import { listProductsFromDb } from "@/db/queries";
import { handleApiError, ok } from "@/lib/api-utils";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim().toLowerCase();
    const category = searchParams.get("category") ?? "";
    const marketplace = searchParams.get("marketplace") ?? "";
    const trend = searchParams.get("trend") ?? "";
    const competition = searchParams.get("competition") ?? "";
    const sort = searchParams.get("sort") ?? "score";
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(searchParams.get("limit") ?? "50") || 50),
    );

    let items = await listProductsFromDb();

    if (q) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.ean.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q)) ||
          p.summary.toLowerCase().includes(q),
      );
    }

    if (category && category !== "all") {
      items = items.filter((p) => p.categoryId === category);
    }

    if (marketplace && marketplace !== "all") {
      items = items.filter(
        (p) =>
          p.primaryMarketplace === marketplace ||
          p.offers.some((o) => o.marketplace === marketplace),
      );
    }

    if (trend && trend !== "all") {
      items = items.filter((p) => p.trendStatus === trend);
    }

    if (competition && competition !== "all") {
      items = items.filter((p) => p.competition === competition);
    }

    items.sort((a, b) => {
      switch (sort) {
        case "growth":
          return b.growth30dPct - a.growth30dPct;
        case "demand":
          return b.estimatedMonthlyDemand - a.estimatedMonthlyDemand;
        case "price_asc":
          return a.avgSalePrice - b.avgSalePrice;
        case "price_desc":
          return b.avgSalePrice - a.avgSalePrice;
        case "score":
        default:
          return b.opportunityScore - a.opportunityScore;
      }
    });

    const total = items.length;
    const start = (page - 1) * limit;
    const paginated = items.slice(start, start + limit);

    return ok({
      items: paginated,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
