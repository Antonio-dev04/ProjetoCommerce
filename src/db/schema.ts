import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type {
  CategoryId,
  MarginInput,
  MarginResult,
} from "@/types/commerce";

export const workspaces = pgTable("workspaces", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  plan: text("plan").notNull().default("free"), // free | starter | pro | scale
  monthlyUnlockQuota: integer("monthly_unlock_quota").notNull().default(3),
  defaultTaxRegime: text("default_tax_regime").notNull().default("simples"), // mei | simples | presumido
  defaultTaxRatePct: doublePrecision("default_tax_rate_pct").notNull().default(6),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().default("owner"), // owner | admin | member
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const categories = pgTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const canonicalProducts = pgTable("canonical_products", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  ean: text("ean").notNull().default(""),
  categoryId: text("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "restrict" }),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  primaryMarketplace: text("primary_marketplace").notNull(),
  trendStatus: text("trend_status").notNull(),
  growth30dPct: doublePrecision("growth_30d_pct").notNull().default(0),
  opportunityScore: integer("opportunity_score").notNull().default(0),
  competition: text("competition").notNull(),
  avgSalePrice: doublePrecision("avg_sale_price").notNull(),
  estimatedWholesaleCost: doublePrecision("estimated_wholesale_cost").notNull(),
  estimatedWeightGrams: integer("estimated_weight_grams").notNull().default(0),
  estimatedMonthlyDemand: integer("estimated_monthly_demand").notNull().default(0),
  summary: text("summary").notNull().default(""),
  lastUpdatedAt: text("last_updated_at").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const marketplaceListings = pgTable(
  "marketplace_listings",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => canonicalProducts.id, { onDelete: "cascade" }),
    marketplace: text("marketplace").notNull(),
    minPrice: doublePrecision("min_price").notNull(),
    avgPrice: doublePrecision("avg_price").notNull(),
    maxPrice: doublePrecision("max_price").notNull(),
    activeSellers: integer("active_sellers").notNull().default(0),
    estimatedMonthlySales: integer("estimated_monthly_sales").notNull().default(0),
    referenceUrl: text("reference_url").notNull().default(""),
    defaultModality: text("default_modality").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("marketplace_listings_product_channel_idx").on(
      table.productId,
      table.marketplace,
    ),
  ],
);

export const priceSnapshots = pgTable(
  "price_snapshots",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => canonicalProducts.id, { onDelete: "cascade" }),
    snapshotDate: text("snapshot_date").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    mlPrice: doublePrecision("ml_price"),
    shopeePrice: doublePrecision("shopee_price"),
    amazonPrice: doublePrecision("amazon_price"),
    tiktokPrice: doublePrecision("tiktok_price"),
    aliexpressPrice: doublePrecision("aliexpress_price"),
    sheinPrice: doublePrecision("shein_price"),
    temuPrice: doublePrecision("temu_price"),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("price_snapshots_product_date_idx").on(
      table.productId,
      table.snapshotDate,
    ),
  ],
);

export const suppliers = pgTable("suppliers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  cnpj: text("cnpj").notNull().default(""),
  cnpjVerified: boolean("cnpj_verified").notNull().default(false),
  city: text("city").notNull().default(""),
  state: text("state").notNull().default(""),
  hub: text("hub").notNull().default(""),
  categories: jsonb("categories").$type<CategoryId[]>().notNull().default([]),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  moqBRL: doublePrecision("moq_brl").notNull().default(0),
  moqUnits: integer("moq_units").notNull().default(1),
  issuesNFe: boolean("issues_nfe").notNull().default(false),
  shipsNationwide: boolean("ships_nationwide").notNull().default(true),
  avgDispatchDays: integer("avg_dispatch_days").notNull().default(2),
  whatsapp: text("whatsapp").notNull().default(""),
  websiteUrl: text("website_url").notNull().default(""),
  instagramHandle: text("instagram_handle").notNull().default(""),
  priceTier: text("price_tier").notNull().default("intermediario"),
  description: text("description").notNull().default(""),
  status: text("status").notNull().default("active"), // active | suspended
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const supplierReports = pgTable("supplier_reports", {
  id: text("id").primaryKey(),
  supplierId: text("supplier_id")
    .notNull()
    .references(() => suppliers.id, { onDelete: "cascade" }),
  workspaceId: text("workspace_id").references(() => workspaces.id, {
    onDelete: "set null",
  }),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  reporterName: text("reporter_name").notNull().default("Lojista"),
  reason: text("reason").notNull(), // invalid_contact | no_nfe | scam_suspicion | outdated_prices | other
  details: text("details").notNull().default(""),
  status: text("status").notNull().default("open"), // open | reviewed | dismissed
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const supplierProductLinks = pgTable(
  "supplier_product_links",
  {
    id: text("id").primaryKey(),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => canonicalProducts.id, { onDelete: "cascade" }),
    minWholesalePrice: doublePrecision("min_wholesale_price").notNull(),
    maxWholesalePrice: doublePrecision("max_wholesale_price").notNull(),
    minUnits: integer("min_units").notNull().default(1),
    source: text("source").notNull().default("curated"), // curated | community | semantic
  },
  (table) => [
    uniqueIndex("supplier_product_links_unique_idx").on(
      table.supplierId,
      table.productId,
    ),
  ],
);

export const supplierReviews = pgTable("supplier_reviews", {
  id: text("id").primaryKey(),
  supplierId: text("supplier_id")
    .notNull()
    .references(() => suppliers.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  authorName: text("author_name").notNull(),
  authorPlan: text("author_plan").notNull().default("Starter"),
  rating: integer("rating").notNull(),
  qualityScore: integer("quality_score").notNull(),
  deliveryScore: integer("delivery_score").notNull(),
  comment: text("comment").notNull().default(""),
  verifiedPurchase: boolean("verified_purchase").notNull().default(false),
  status: text("status").notNull().default("published"), // published | pending | hidden
  createdAtLabel: text("created_at_label").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const supplierContactUnlocks = pgTable(
  "supplier_contact_unlocks",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "cascade" }),
    monthKey: text("month_key").notNull(), // YYYY-MM
    unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("supplier_contact_unlocks_unique_idx").on(
      table.workspaceId,
      table.supplierId,
    ),
  ],
);

export const marketplaceFeeRules = pgTable("marketplace_fee_rules", {
  id: text("id").primaryKey(), // modality e.g. "ml_classico"
  version: text("version").notNull(),
  effectiveFrom: text("effective_from").notNull(),
  marketplace: text("marketplace").notNull(),
  label: text("label").notNull(),
  shortLabel: text("short_label").notNull(),
  description: text("description").notNull(),
  categoryCommissions: jsonb("category_commissions")
    .$type<Record<CategoryId, number>>()
    .notNull(),
  commissionCapBRL: doublePrecision("commission_cap_brl"),
  minCommissionBRL: doublePrecision("min_commission_brl"),
  defaultShippingBRL: doublePrecision("default_shipping_brl").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const watchlistItems = pgTable(
  "watchlist_items",
  {
    id: text("id").primaryKey(),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => canonicalProducts.id, { onDelete: "cascade" }),
    targetBuyCost: doublePrecision("target_buy_cost").notNull().default(0),
    alertDropPct: doublePrecision("alert_drop_pct").notNull().default(5),
    notes: text("notes").notNull().default(""),
    addedAtLabel: text("added_at_label").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("watchlist_items_workspace_product_idx").on(
      table.workspaceId,
      table.productId,
    ),
  ],
);

export const marginSimulations = pgTable("margin_simulations", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  productId: text("product_id").references(() => canonicalProducts.id, {
    onDelete: "set null",
  }),
  productName: text("product_name").notNull(),
  input: jsonb("input").$type<MarginInput>().notNull(),
  result: jsonb("result").$type<MarginResult>().notNull(),
  createdAtLabel: text("created_at_label").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const ingestionJobs = pgTable("ingestion_jobs", {
  id: text("id").primaryKey(),
  marketplace: text("marketplace").notNull(),
  status: text("status").notNull().default("running"), // running | completed | failed
  itemsUpdated: integer("items_updated").notNull().default(0),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

export const marketplaceConnections = pgTable("marketplace_connections", {
  provider: text("provider").primaryKey(), // e.g. "mercadolivre"
  accountId: text("account_id"),
  accountNickname: text("account_nickname"),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token"),
  scope: text("scope").notNull().default(""),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const billingSubscriptions = pgTable("billing_subscriptions", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  plan: text("plan").notNull(), // starter | pro | scale
  provider: text("provider").notNull().default("mercadopago"),
  externalId: text("external_id").notNull().default(""),
  status: text("status").notNull().default("pending"), // pending | active | canceled | past_due
  amountBRL: doublePrecision("amount_brl").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const userAlerts = pgTable("user_alerts", {
  id: text("id").primaryKey(),
  workspaceId: text("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  productId: text("product_id")
    .notNull()
    .references(() => canonicalProducts.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // price_drop | target_cost | trend_surge
  title: text("title").notNull(),
  message: text("message").notNull(),
  read: boolean("read").notNull().default(false),
  emailSent: boolean("email_sent").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
