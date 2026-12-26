import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  canonicalProducts,
  ingestionJobs,
  marketplaceListings,
  priceSnapshots,
} from "@/db/schema";
import { evaluateWatchlistAlerts } from "@/lib/alerts";
import { newId } from "@/lib/api-utils";
import {
  amazonBrAdapter,
  shopeeBrAdapter,
  type AdapterProductOffer,
  type MarketplaceAdapter,
} from "@/lib/marketplace-adapters-core";

export {
  amazonBrAdapter,
  shopeeBrAdapter,
  type AdapterProductOffer,
  type MarketplaceAdapter,
};

export async function syncMarketplaceChannel(
  channel: "amazon" | "shopee",
  limitPerCategory = 2,
) {
  const adapter = channel === "amazon" ? amazonBrAdapter : shopeeBrAdapter;
  const db = getDb();
  const jobId = newId("job");

  await db.insert(ingestionJobs).values({
    id: jobId,
    marketplace: channel,
    status: "running",
    itemsUpdated: 0,
  });

  try {
    const offers = await adapter.fetchTrendingOffers(limitPerCategory);
    const todayLabel = new Date().toLocaleDateString("pt-BR");
    let itemsUpdated = 0;

    for (const offer of offers) {
      const productId = `prod-${offer.externalId}`;
      const estimatedWholesaleCost = Number((offer.avgPrice * 0.42).toFixed(2));

      await db
        .insert(canonicalProducts)
        .values({
          id: productId,
          name: offer.name,
          ean: "",
          categoryId: offer.categoryId,
          tags: offer.tags,
          primaryMarketplace: channel,
          trendStatus: offer.trendStatus,
          growth30dPct: offer.growth30dPct,
          opportunityScore: offer.opportunityScore,
          competition: offer.competition,
          avgSalePrice: offer.avgPrice,
          estimatedWholesaleCost,
          estimatedWeightGrams: 350,
          estimatedMonthlyDemand: offer.estimatedMonthlySales,
          summary: `Oferta sincronizada via adaptador ${adapter.label}.`,
          lastUpdatedAt: todayLabel,
        })
        .onConflictDoUpdate({
          target: canonicalProducts.id,
          set: {
            avgSalePrice: offer.avgPrice,
            estimatedMonthlyDemand: offer.estimatedMonthlySales,
            opportunityScore: offer.opportunityScore,
            lastUpdatedAt: todayLabel,
          },
        });

      await db
        .insert(marketplaceListings)
        .values({
          id: `lst-${channel}-${offer.externalId}`,
          productId,
          marketplace: channel,
          minPrice: offer.minPrice,
          avgPrice: offer.avgPrice,
          maxPrice: offer.maxPrice,
          activeSellers: offer.activeSellers,
          estimatedMonthlySales: offer.estimatedMonthlySales,
          referenceUrl: offer.referenceUrl,
          defaultModality: offer.defaultModality,
        })
        .onConflictDoUpdate({
          target: [marketplaceListings.productId, marketplaceListings.marketplace],
          set: {
            minPrice: offer.minPrice,
            avgPrice: offer.avgPrice,
            maxPrice: offer.maxPrice,
            activeSellers: offer.activeSellers,
            estimatedMonthlySales: offer.estimatedMonthlySales,
            updatedAt: new Date(),
          },
        });

      await db
        .insert(priceSnapshots)
        .values({
          id: `snp-${productId}-${todayLabel}`,
          productId,
          snapshotDate: todayLabel,
          sortOrder: Math.floor(Date.now() / 1000),
          amazonPrice: channel === "amazon" ? offer.avgPrice : null,
          shopeePrice: channel === "shopee" ? offer.avgPrice : null,
        })
        .onConflictDoUpdate({
          target: [priceSnapshots.productId, priceSnapshots.snapshotDate],
          set: {
            ...(channel === "amazon" ? { amazonPrice: offer.avgPrice } : {}),
            ...(channel === "shopee" ? { shopeePrice: offer.avgPrice } : {}),
          },
        });

      itemsUpdated++;
    }

    await db
      .update(ingestionJobs)
      .set({
        status: "completed",
        itemsUpdated,
        finishedAt: new Date(),
      })
      .where(eq(ingestionJobs.id, jobId));

    const alerts = await evaluateWatchlistAlerts().catch(() => null);

    return { channel, itemsUpdated, alerts };
  } catch (err) {
    await db
      .update(ingestionJobs)
      .set({
        status: "failed",
        errorMessage: err instanceof Error ? err.message : "Erro desconhecido",
        finishedAt: new Date(),
      })
      .where(eq(ingestionJobs.id, jobId));
    throw err;
  }
}
