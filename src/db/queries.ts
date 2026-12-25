import { asc, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  canonicalProducts,
  marginSimulations,
  marketplaceFeeRules,
  marketplaceListings,
  priceSnapshots,
  supplierContactUnlocks,
  supplierProductLinks,
  supplierReviews,
  suppliers,
  watchlistItems,
} from "@/db/schema";
import {
  maskInstagram,
  maskWebsite,
  maskWhatsapp,
} from "@/lib/api-utils";
import type { FeeRuleVersion } from "@/lib/margin-engine";
import type {
  CategoryId,
  CompetitionLevel,
  ListingModality,
  MarketplaceId,
  MarketplaceOffer,
  PriceSnapshot,
  RadarProduct,
  SavedSimulation,
  Supplier,
  SupplierProductLink,
  SupplierReview,
  TrendStatus,
  WatchlistEntry,
} from "@/types/commerce";

export async function listProductsFromDb(): Promise<RadarProduct[]> {
  const db = getDb();
  const [productRows, listingRows, snapshotRows] = await Promise.all([
    db
      .select()
      .from(canonicalProducts)
      .orderBy(desc(canonicalProducts.opportunityScore)),
    db.select().from(marketplaceListings),
    db.select().from(priceSnapshots).orderBy(asc(priceSnapshots.sortOrder)),
  ]);

  const offersByProduct = new Map<string, MarketplaceOffer[]>();
  for (const row of listingRows) {
    const list = offersByProduct.get(row.productId) ?? [];
    list.push({
      marketplace: row.marketplace as MarketplaceId,
      minPrice: row.minPrice,
      avgPrice: row.avgPrice,
      maxPrice: row.maxPrice,
      activeSellers: row.activeSellers,
      estimatedMonthlySales: row.estimatedMonthlySales,
      referenceUrl: row.referenceUrl,
      defaultModality: row.defaultModality as ListingModality,
    });
    offersByProduct.set(row.productId, list);
  }

  const historyByProduct = new Map<string, PriceSnapshot[]>();
  for (const row of snapshotRows) {
    const list = historyByProduct.get(row.productId) ?? [];
    const point: PriceSnapshot = { date: row.snapshotDate };
    if (row.mlPrice !== null) point.mlPrice = row.mlPrice;
    if (row.shopeePrice !== null) point.shopeePrice = row.shopeePrice;
    if (row.amazonPrice !== null) point.amazonPrice = row.amazonPrice;
    if (row.tiktokPrice !== null) point.tiktokPrice = row.tiktokPrice;
    if (row.aliexpressPrice !== null) point.aliexpressPrice = row.aliexpressPrice;
    if (row.sheinPrice !== null) point.sheinPrice = row.sheinPrice;
    if (row.temuPrice !== null) point.temuPrice = row.temuPrice;
    list.push(point);
    historyByProduct.set(row.productId, list);
  }

  return productRows.map((p) => ({
    id: p.id,
    name: p.name,
    ean: p.ean,
    categoryId: p.categoryId as CategoryId,
    tags: p.tags,
    primaryMarketplace: p.primaryMarketplace as MarketplaceId,
    trendStatus: p.trendStatus as TrendStatus,
    growth30dPct: p.growth30dPct,
    opportunityScore: p.opportunityScore,
    competition: p.competition as CompetitionLevel,
    avgSalePrice: p.avgSalePrice,
    estimatedWholesaleCost: p.estimatedWholesaleCost,
    estimatedWeightGrams: p.estimatedWeightGrams,
    estimatedMonthlyDemand: p.estimatedMonthlyDemand,
    lastUpdatedAt: p.lastUpdatedAt,
    summary: p.summary,
    offers: offersByProduct.get(p.id) ?? [],
    priceHistory: historyByProduct.get(p.id) ?? [],
  }));
}

export async function getProductByIdFromDb(
  productId: string,
): Promise<RadarProduct | null> {
  const db = getDb();
  const [p] = await db
    .select()
    .from(canonicalProducts)
    .where(eq(canonicalProducts.id, productId))
    .limit(1);

  if (!p) return null;

  const [listingRows, snapshotRows] = await Promise.all([
    db
      .select()
      .from(marketplaceListings)
      .where(eq(marketplaceListings.productId, productId)),
    db
      .select()
      .from(priceSnapshots)
      .where(eq(priceSnapshots.productId, productId))
      .orderBy(asc(priceSnapshots.sortOrder)),
  ]);

  return {
    id: p.id,
    name: p.name,
    ean: p.ean,
    categoryId: p.categoryId as CategoryId,
    tags: p.tags,
    primaryMarketplace: p.primaryMarketplace as MarketplaceId,
    trendStatus: p.trendStatus as TrendStatus,
    growth30dPct: p.growth30dPct,
    opportunityScore: p.opportunityScore,
    competition: p.competition as CompetitionLevel,
    avgSalePrice: p.avgSalePrice,
    estimatedWholesaleCost: p.estimatedWholesaleCost,
    estimatedWeightGrams: p.estimatedWeightGrams,
    estimatedMonthlyDemand: p.estimatedMonthlyDemand,
    lastUpdatedAt: p.lastUpdatedAt,
    summary: p.summary,
    offers: listingRows.map((row) => ({
      marketplace: row.marketplace as MarketplaceId,
      minPrice: row.minPrice,
      avgPrice: row.avgPrice,
      maxPrice: row.maxPrice,
      activeSellers: row.activeSellers,
      estimatedMonthlySales: row.estimatedMonthlySales,
      referenceUrl: row.referenceUrl,
      defaultModality: row.defaultModality as ListingModality,
    })),
    priceHistory: snapshotRows.map((row) => {
      const point: PriceSnapshot = { date: row.snapshotDate };
      if (row.mlPrice !== null) point.mlPrice = row.mlPrice;
      if (row.shopeePrice !== null) point.shopeePrice = row.shopeePrice;
      if (row.amazonPrice !== null) point.amazonPrice = row.amazonPrice;
      if (row.tiktokPrice !== null) point.tiktokPrice = row.tiktokPrice;
      if (row.aliexpressPrice !== null) point.aliexpressPrice = row.aliexpressPrice;
      if (row.sheinPrice !== null) point.sheinPrice = row.sheinPrice;
      if (row.temuPrice !== null) point.temuPrice = row.temuPrice;
      return point;
    }),
  };
}

export async function listSuppliersFromDb(
  unlockedIds: Set<string>,
  options?: {
    includeSuspended?: boolean;
    unmaskAll?: boolean;
    anonymize?: boolean;
  },
): Promise<(Supplier & { contactUnlocked: boolean })[]> {
  const db = getDb();
  const [supplierRows, linkRows, productRows, reviewRows] = await Promise.all([
    options?.includeSuspended
      ? db.select().from(suppliers).orderBy(asc(suppliers.name))
      : db
          .select()
          .from(suppliers)
          .where(eq(suppliers.status, "active"))
          .orderBy(asc(suppliers.name)),
    db.select().from(supplierProductLinks),
    db
      .select({ id: canonicalProducts.id, name: canonicalProducts.name })
      .from(canonicalProducts),
    db
      .select()
      .from(supplierReviews)
      .where(eq(supplierReviews.status, "published"))
      .orderBy(desc(supplierReviews.createdAt)),
  ]);

  const productNameById = new Map(productRows.map((p) => [p.id, p.name]));

  const linksBySupplier = new Map<string, SupplierProductLink[]>();
  for (const link of linkRows) {
    const list = linksBySupplier.get(link.supplierId) ?? [];
    list.push({
      productId: link.productId,
      productName: productNameById.get(link.productId),
      minWholesalePrice: link.minWholesalePrice,
      maxWholesalePrice: link.maxWholesalePrice,
      minUnits: link.minUnits,
    });
    linksBySupplier.set(link.supplierId, list);
  }

  const reviewsBySupplier = new Map<string, SupplierReview[]>();
  for (const rev of reviewRows) {
    const list = reviewsBySupplier.get(rev.supplierId) ?? [];
    list.push({
      id: rev.id,
      authorName: rev.authorName,
      authorPlan: rev.authorPlan as SupplierReview["authorPlan"],
      createdAt: rev.createdAtLabel,
      rating: rev.rating,
      qualityScore: rev.qualityScore,
      deliveryScore: rev.deliveryScore,
      comment: rev.comment,
      verifiedPurchase: rev.verifiedPurchase,
    });
    reviewsBySupplier.set(rev.supplierId, list);
  }

  return supplierRows.map((s, idx) => {
    if (options?.anonymize) {
      const rawReviews = reviewsBySupplier.get(s.id) ?? [];
      return {
        id: s.id,
        name: `Fornecedor Verificado #${idx + 1}`,
        cnpj: "**.***.***/****-**",
        cnpjVerified: s.cnpjVerified,
        city: "",
        state: s.state,
        hub: "Polo verificado",
        categories: s.categories,
        tags: s.tags,
        moqBRL: s.moqBRL,
        moqUnits: s.moqUnits,
        issuesNFe: s.issuesNFe,
        shipsNationwide: s.shipsNationwide,
        avgDispatchDays: s.avgDispatchDays,
        whatsapp: "",
        websiteUrl: "",
        instagramHandle: "",
        priceTier: s.priceTier as Supplier["priceTier"],
        description:
          "Crie sua conta grátis para ver os dados completos, CNPJ e liberar o contato deste fornecedor.",
        productLinks: [],
        reviews: rawReviews.map((rev) => ({
          ...rev,
          authorName: "Lojista verificado",
          comment: "",
        })),
        contactUnlocked: false,
        status: (s.status as Supplier["status"]) ?? "active",
      };
    }

    const isUnlocked = Boolean(options?.unmaskAll) || unlockedIds.has(s.id);
    return {
      id: s.id,
      name: s.name,
      cnpj: s.cnpj,
      cnpjVerified: s.cnpjVerified,
      city: s.city,
      state: s.state,
      hub: s.hub,
      categories: s.categories,
      tags: s.tags,
      moqBRL: s.moqBRL,
      moqUnits: s.moqUnits,
      issuesNFe: s.issuesNFe,
      shipsNationwide: s.shipsNationwide,
      avgDispatchDays: s.avgDispatchDays,
      whatsapp: isUnlocked ? s.whatsapp : maskWhatsapp(s.whatsapp),
      websiteUrl: isUnlocked ? s.websiteUrl : maskWebsite(s.websiteUrl),
      instagramHandle: isUnlocked
        ? s.instagramHandle
        : maskInstagram(s.instagramHandle),
      priceTier: s.priceTier as Supplier["priceTier"],
      description: s.description,
      productLinks: linksBySupplier.get(s.id) ?? [],
      reviews: reviewsBySupplier.get(s.id) ?? [],
      contactUnlocked: isUnlocked,
      status: (s.status as Supplier["status"]) ?? "active",
    };
  });
}

export async function searchSupplierIdsByTrgm(
  query: string,
): Promise<string[] | null> {
  const q = query.trim();
  if (q.length < 3) return null;

  try {
    const db = getDb();
    const pattern = `%${q}%`;
    const rows = await db.execute<{ id: string }>(sql`
      SELECT id
      FROM suppliers
      WHERE status = 'active'
        AND (
          name % ${q}
          OR hub % ${q}
          OR city % ${q}
          OR description % ${q}
          OR name ILIKE ${pattern}
          OR hub ILIKE ${pattern}
          OR city ILIKE ${pattern}
          OR description ILIKE ${pattern}
        )
      ORDER BY GREATEST(
        similarity(name, ${q}),
        similarity(hub, ${q}),
        similarity(city, ${q})
      ) DESC
      LIMIT 100
    `);
    return rows.map((r) => r.id);
  } catch {
    return null;
  }
}

export async function listFeeRulesFromDb(): Promise<
  Record<ListingModality, FeeRuleVersion>
> {
  const db = getDb();
  const rows = await db
    .select()
    .from(marketplaceFeeRules)
    .where(eq(marketplaceFeeRules.isActive, true));

  const map = {} as Record<ListingModality, FeeRuleVersion>;
  for (const r of rows) {
    const modality = r.id as ListingModality;
    map[modality] = {
      version: r.version,
      effectiveFrom: r.effectiveFrom,
      modality,
      marketplace: r.marketplace as MarketplaceId,
      label: r.label,
      shortLabel: r.shortLabel,
      description: r.description,
      categoryCommissions: r.categoryCommissions,
      ...(r.commissionCapBRL !== null ? { commissionCapBRL: r.commissionCapBRL } : {}),
      ...(r.minCommissionBRL !== null ? { minCommissionBRL: r.minCommissionBRL } : {}),
      defaultShippingBRL: r.defaultShippingBRL,
    };
  }
  return map;
}

export async function getWorkspaceStateFromDb(workspaceId: string) {
  const db = getDb();
  const [watchRows, simRows, unlockRows] = await Promise.all([
    db
      .select()
      .from(watchlistItems)
      .where(eq(watchlistItems.workspaceId, workspaceId))
      .orderBy(desc(watchlistItems.createdAt)),
    db
      .select()
      .from(marginSimulations)
      .where(eq(marginSimulations.workspaceId, workspaceId))
      .orderBy(desc(marginSimulations.createdAt))
      .limit(50),
    db
      .select({ supplierId: supplierContactUnlocks.supplierId })
      .from(supplierContactUnlocks)
      .where(eq(supplierContactUnlocks.workspaceId, workspaceId)),
  ]);

  const watchlist: WatchlistEntry[] = watchRows.map((w) => ({
    productId: w.productId,
    addedAt: w.addedAtLabel,
    targetBuyCost: w.targetBuyCost,
    alertDropPct: w.alertDropPct,
    notes: w.notes,
  }));

  const simulations: SavedSimulation[] = simRows.map((s) => ({
    id: s.id,
    createdAt: s.createdAtLabel,
    ...(s.productId ? { productId: s.productId } : {}),
    productName: s.productName,
    input: s.input,
    result: s.result,
  }));

  const unlockedSupplierIds = unlockRows.map((u) => u.supplierId);

  return { watchlist, simulations, unlockedSupplierIds };
}
