export type MarketplaceId =
  | "mercadolivre"
  | "shopee"
  | "amazon"
  | "tiktokshop"
  | "aliexpress"
  | "shein"
  | "temu";

export type ListingModality =
  | "ml_classico"
  | "ml_premium"
  | "shopee_padrao"
  | "shopee_frete_gratis"
  | "amazon_fbm"
  | "amazon_fba"
  | "tiktok_shop"
  | "aliexpress_br"
  | "shein_br"
  | "temu_br";

export type TaxRegime = "mei" | "simples" | "presumido";

export type CategoryId =
  | "casa-cozinha"
  | "eletronicos"
  | "beleza-saude"
  | "pet-shop"
  | "ferramentas-auto";

export type TrendStatus = "explosao" | "em_alta" | "estavel";

export type CompetitionLevel = "baixa" | "media" | "alta";

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
}

export interface PriceSnapshot {
  date: string; // e.g. "01/12"
  mlPrice?: number;
  shopeePrice?: number;
  amazonPrice?: number;
  tiktokPrice?: number;
  aliexpressPrice?: number;
  sheinPrice?: number;
  temuPrice?: number;
}

export interface MarketplaceOffer {
  marketplace: MarketplaceId;
  minPrice: number;
  avgPrice: number;
  maxPrice: number;
  activeSellers: number;
  estimatedMonthlySales: number;
  referenceUrl: string;
  defaultModality: ListingModality;
}

export interface RadarProduct {
  id: string;
  name: string;
  ean: string;
  categoryId: CategoryId;
  tags: string[];
  primaryMarketplace: MarketplaceId;
  trendStatus: TrendStatus;
  growth30dPct: number;
  opportunityScore: number; // 0 - 100
  competition: CompetitionLevel;
  avgSalePrice: number;
  estimatedWholesaleCost: number;
  estimatedWeightGrams: number;
  estimatedMonthlyDemand: number;
  lastUpdatedAt: string;
  summary: string;
  offers: MarketplaceOffer[];
  priceHistory: PriceSnapshot[];
}

export interface SupplierReview {
  id: string;
  authorName: string;
  authorPlan: "Starter" | "Pro" | "Scale";
  createdAt: string;
  rating: number; // 1 - 5
  qualityScore: number;
  deliveryScore: number;
  comment: string;
  verifiedPurchase: boolean;
}

export interface SupplierProductLink {
  productId: string;
  productName?: string;
  minWholesalePrice: number;
  maxWholesalePrice: number;
  minUnits: number;
}

export interface Supplier {
  id: string;
  name: string;
  cnpj: string;
  cnpjVerified: boolean;
  city: string;
  state: string;
  hub: string; // ex.: "25 de Março", "Brás", "Importadora Itajaí"
  categories: CategoryId[];
  tags: string[];
  moqBRL: number;
  moqUnits: number;
  issuesNFe: boolean;
  shipsNationwide: boolean;
  avgDispatchDays: number;
  whatsapp: string;
  websiteUrl: string;
  instagramHandle: string;
  priceTier: "economico" | "intermediario" | "premium";
  description: string;
  productLinks: SupplierProductLink[];
  reviews: SupplierReview[];
  contactUnlocked?: boolean;
  status?: "active" | "suspended";
}

export type SupplierReportReason =
  | "invalid_contact"
  | "no_nfe"
  | "scam_suspicion"
  | "outdated_prices"
  | "other";

export interface SupplierReport {
  id: string;
  supplierId: string;
  supplierName?: string;
  supplierStatus?: "active" | "suspended";
  reporterName: string;
  reason: SupplierReportReason;
  details: string;
  status: "open" | "reviewed" | "dismissed";
  createdAt: string;
}

export interface MarginInput {
  modality: ListingModality;
  categoryId: CategoryId;
  salePrice: number;
  unitCost: number;
  packagingCost: number;
  shippingCost: number;
  useAutoShipping?: boolean;
  taxRegime: TaxRegime;
  taxRatePct: number;
  adsAcosPct: number;
  targetMarginPct?: number;
}

export type MarginHealth = "excelente" | "saudavel" | "apertada" | "prejuizo";

export interface MarginResult {
  modality: ListingModality;
  marketplace: MarketplaceId;
  modalityLabel: string;
  salePrice: number;
  unitCost: number;
  commissionRatePct: number;
  commissionValue: number;
  commissionCapped: boolean;
  fixedFeeValue: number;
  shippingCost: number;
  packagingCost: number;
  taxRatePct: number;
  taxValue: number;
  adsValue: number;
  totalDeductions: number;
  netProfit: number;
  netMarginPct: number;
  roiPct: number;
  breakevenPrice: number;
  suggestedPriceForTargetMargin: number | null;
  targetMarginPct: number;
  health: MarginHealth;
}

export interface SavedSimulation {
  id: string;
  createdAt: string;
  productId?: string;
  productName: string;
  input: MarginInput;
  result: MarginResult;
}

export interface WatchlistEntry {
  productId: string;
  addedAt: string;
  targetBuyCost: number;
  alertDropPct: number;
  notes: string;
}
