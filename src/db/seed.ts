import { sql } from "drizzle-orm";
import { getDb } from "./index";
import {
  canonicalProducts,
  categories,
  marketplaceFeeRules,
  marketplaceListings,
  priceSnapshots,
  supplierContactUnlocks,
  supplierProductLinks,
  supplierReviews,
  suppliers,
  users,
  watchlistItems,
  workspaces,
} from "./schema";
import {
  CATEGORIES,
  SEED_PRODUCTS,
  SEED_SUPPLIERS,
} from "../data/seed";
import { MARKETPLACE_FEE_RULES } from "../lib/margin-engine";
import { hashPassword, DEMO_WORKSPACE_ID } from "../lib/auth";
import { getCurrentMonthKey } from "../lib/api-utils";

async function seed() {
  const db = getDb();
  console.log("Seeding ProjetoCommerce database...");

  // 1. Categories
  for (let i = 0; i < CATEGORIES.length; i++) {
    const cat = CATEGORIES[i];
    await db
      .insert(categories)
      .values({
        id: cat.id,
        name: cat.name,
        shortName: cat.shortName,
        sortOrder: i,
      })
      .onConflictDoUpdate({
        target: categories.id,
        set: {
          name: cat.name,
          shortName: cat.shortName,
          sortOrder: i,
        },
      });
  }

  // 2. Fee rules
  for (const rule of Object.values(MARKETPLACE_FEE_RULES)) {
    await db
      .insert(marketplaceFeeRules)
      .values({
        id: rule.modality,
        version: rule.version,
        effectiveFrom: rule.effectiveFrom,
        marketplace: rule.marketplace,
        label: rule.label,
        shortLabel: rule.shortLabel,
        description: rule.description,
        categoryCommissions: rule.categoryCommissions,
        commissionCapBRL: rule.commissionCapBRL ?? null,
        minCommissionBRL: rule.minCommissionBRL ?? null,
        defaultShippingBRL: rule.defaultShippingBRL,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: marketplaceFeeRules.id,
        set: {
          version: rule.version,
          effectiveFrom: rule.effectiveFrom,
          label: rule.label,
          shortLabel: rule.shortLabel,
          description: rule.description,
          categoryCommissions: rule.categoryCommissions,
          commissionCapBRL: rule.commissionCapBRL ?? null,
          minCommissionBRL: rule.minCommissionBRL ?? null,
          defaultShippingBRL: rule.defaultShippingBRL,
          isActive: true,
          updatedAt: new Date(),
        },
      });
  }

  // 3. Products + listings + snapshots (opt-in via SEED_DEMO_PRODUCTS=true)
  if (process.env.SEED_DEMO_PRODUCTS === "true") {
    for (const product of SEED_PRODUCTS) {
    await db
      .insert(canonicalProducts)
      .values({
        id: product.id,
        name: product.name,
        ean: product.ean,
        categoryId: product.categoryId,
        tags: product.tags,
        primaryMarketplace: product.primaryMarketplace,
        trendStatus: product.trendStatus,
        growth30dPct: product.growth30dPct,
        opportunityScore: product.opportunityScore,
        competition: product.competition,
        avgSalePrice: product.avgSalePrice,
        estimatedWholesaleCost: product.estimatedWholesaleCost,
        estimatedWeightGrams: product.estimatedWeightGrams,
        estimatedMonthlyDemand: product.estimatedMonthlyDemand,
        summary: product.summary,
        lastUpdatedAt: product.lastUpdatedAt,
      })
      .onConflictDoUpdate({
        target: canonicalProducts.id,
        set: {
          name: product.name,
          ean: product.ean,
          categoryId: product.categoryId,
          tags: product.tags,
          primaryMarketplace: product.primaryMarketplace,
          trendStatus: product.trendStatus,
          growth30dPct: product.growth30dPct,
          opportunityScore: product.opportunityScore,
          competition: product.competition,
          avgSalePrice: product.avgSalePrice,
          estimatedWholesaleCost: product.estimatedWholesaleCost,
          estimatedWeightGrams: product.estimatedWeightGrams,
          estimatedMonthlyDemand: product.estimatedMonthlyDemand,
          summary: product.summary,
          lastUpdatedAt: product.lastUpdatedAt,
        },
      });

    for (const offer of product.offers) {
      const listingId = `${product.id}__${offer.marketplace}`;
      await db
        .insert(marketplaceListings)
        .values({
          id: listingId,
          productId: product.id,
          marketplace: offer.marketplace,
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
            referenceUrl: offer.referenceUrl,
            defaultModality: offer.defaultModality,
            updatedAt: new Date(),
          },
        });
    }

    for (let i = 0; i < product.priceHistory.length; i++) {
      const snap = product.priceHistory[i];
      const snapId = `${product.id}__${snap.date.replace(/\//g, "-")}`;
      await db
        .insert(priceSnapshots)
        .values({
          id: snapId,
          productId: product.id,
          snapshotDate: snap.date,
          sortOrder: i,
          mlPrice: snap.mlPrice ?? null,
          shopeePrice: snap.shopeePrice ?? null,
          amazonPrice: snap.amazonPrice ?? null,
          tiktokPrice: snap.tiktokPrice ?? null,
          aliexpressPrice: snap.aliexpressPrice ?? null,
          sheinPrice: snap.sheinPrice ?? null,
          temuPrice: snap.temuPrice ?? null,
        })
        .onConflictDoUpdate({
          target: [priceSnapshots.productId, priceSnapshots.snapshotDate],
          set: {
            sortOrder: i,
            mlPrice: snap.mlPrice ?? null,
            shopeePrice: snap.shopeePrice ?? null,
            amazonPrice: snap.amazonPrice ?? null,
            tiktokPrice: snap.tiktokPrice ?? null,
            aliexpressPrice: snap.aliexpressPrice ?? null,
            sheinPrice: snap.sheinPrice ?? null,
            temuPrice: snap.temuPrice ?? null,
          },
        });
    }
    }
  }

  // 4. Suppliers + links + reviews
  for (const sup of SEED_SUPPLIERS) {
    await db
      .insert(suppliers)
      .values({
        id: sup.id,
        name: sup.name,
        cnpj: sup.cnpj,
        cnpjVerified: sup.cnpjVerified,
        city: sup.city,
        state: sup.state,
        hub: sup.hub,
        categories: sup.categories,
        tags: sup.tags,
        moqBRL: sup.moqBRL,
        moqUnits: sup.moqUnits,
        issuesNFe: sup.issuesNFe,
        shipsNationwide: sup.shipsNationwide,
        avgDispatchDays: sup.avgDispatchDays,
        whatsapp: sup.whatsapp,
        websiteUrl: sup.websiteUrl,
        instagramHandle: sup.instagramHandle,
        priceTier: sup.priceTier,
        description: sup.description,
      })
      .onConflictDoUpdate({
        target: suppliers.id,
        set: {
          name: sup.name,
          cnpj: sup.cnpj,
          cnpjVerified: sup.cnpjVerified,
          city: sup.city,
          state: sup.state,
          hub: sup.hub,
          categories: sup.categories,
          tags: sup.tags,
          moqBRL: sup.moqBRL,
          moqUnits: sup.moqUnits,
          issuesNFe: sup.issuesNFe,
          shipsNationwide: sup.shipsNationwide,
          avgDispatchDays: sup.avgDispatchDays,
          whatsapp: sup.whatsapp,
          websiteUrl: sup.websiteUrl,
          instagramHandle: sup.instagramHandle,
          priceTier: sup.priceTier,
          description: sup.description,
        },
      });

    for (const link of sup.productLinks) {
      await db
        .insert(supplierProductLinks)
        .values({
          id: `${sup.id}__${link.productId}`,
          supplierId: sup.id,
          productId: link.productId,
          minWholesalePrice: link.minWholesalePrice,
          maxWholesalePrice: link.maxWholesalePrice,
          minUnits: link.minUnits,
          source: "curated",
        })
        .onConflictDoUpdate({
          target: [supplierProductLinks.supplierId, supplierProductLinks.productId],
          set: {
            minWholesalePrice: link.minWholesalePrice,
            maxWholesalePrice: link.maxWholesalePrice,
            minUnits: link.minUnits,
            source: "curated",
          },
        });
    }

    for (const rev of sup.reviews) {
      await db
        .insert(supplierReviews)
        .values({
          id: rev.id,
          supplierId: sup.id,
          userId: null,
          authorName: rev.authorName,
          authorPlan: rev.authorPlan,
          rating: rev.rating,
          qualityScore: rev.qualityScore,
          deliveryScore: rev.deliveryScore,
          comment: rev.comment,
          verifiedPurchase: rev.verifiedPurchase,
          status: "published",
          createdAtLabel: rev.createdAt,
        })
        .onConflictDoNothing({ target: supplierReviews.id });
    }
  }

  // 5. Default demo workspace & user
  await db
    .insert(workspaces)
    .values({
      id: DEMO_WORKSPACE_ID,
      name: "Loja Demo",
      slug: "loja-demo",
      plan: "pro",
      monthlyUnlockQuota: 30,
      defaultTaxRegime: "simples",
      defaultTaxRatePct: 6,
    })
    .onConflictDoNothing({ target: workspaces.id });

  await db
    .insert(users)
    .values({
      id: "usr-demo",
      email: "demo@projetocommerce.com.br",
      passwordHash: hashPassword("Demo@2026!"),
      name: "Lojista Demo",
      role: "owner",
      workspaceId: DEMO_WORKSPACE_ID,
    })
    .onConflictDoNothing({ target: users.email });

  // 6. Seed initial watchlist & unlocked supplier for demo workspace
  const initialWatchlist = [
    {
      id: "wl-demo-compressor",
      productId: "prod-compressor-portatil-auto",
      addedAtLabel: "21/12/2026",
      targetBuyCost: 48,
      alertDropPct: 8,
      notes: "Testar primeiro lote de 15 unidades no ML Clássico",
    },
    {
      id: "wl-demo-carregador",
      productId: "prod-carregador-gan-65w",
      addedAtLabel: "21/12/2026",
      targetBuyCost: 38,
      alertDropPct: 5,
      notes: "Validar homologação Anatel com a VoltTech",
    },
  ];

  for (const item of initialWatchlist) {
    await db
      .insert(watchlistItems)
      .values({
        id: item.id,
        workspaceId: DEMO_WORKSPACE_ID,
        productId: item.productId,
        targetBuyCost: item.targetBuyCost,
        alertDropPct: item.alertDropPct,
        notes: item.notes,
        addedAtLabel: item.addedAtLabel,
      })
      .onConflictDoNothing({
        target: [watchlistItems.workspaceId, watchlistItems.productId],
      });
  }

  await db
    .insert(supplierContactUnlocks)
    .values({
      id: "unl-demo-casa-prime",
      workspaceId: DEMO_WORKSPACE_ID,
      supplierId: "sup-atacado-casa-prime",
      monthKey: getCurrentMonthKey(),
    })
    .onConflictDoNothing({
      target: [
        supplierContactUnlocks.workspaceId,
        supplierContactUnlocks.supplierId,
      ],
    });

  const [counts] = await db.execute(
    sql`SELECT
      (SELECT count(*)::int FROM categories) AS categories,
      (SELECT count(*)::int FROM canonical_products) AS products,
      (SELECT count(*)::int FROM suppliers) AS suppliers,
      (SELECT count(*)::int FROM marketplace_fee_rules) AS fee_rules`,
  );

  console.log("Seed completed:", counts);
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
