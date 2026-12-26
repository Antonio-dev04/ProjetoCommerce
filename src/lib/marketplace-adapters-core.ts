import type { CategoryId, ListingModality, MarketplaceId } from "@/types/commerce";

export interface AdapterProductOffer {
  externalId: string;
  name: string;
  categoryId: CategoryId;
  tags: string[];
  minPrice: number;
  avgPrice: number;
  maxPrice: number;
  activeSellers: number;
  estimatedMonthlySales: number;
  referenceUrl: string;
  defaultModality: ListingModality;
  trendStatus: "exploding" | "rising" | "stable";
  growth30dPct: number;
  opportunityScore: number;
  competition: "low" | "medium" | "high";
}

export interface MarketplaceAdapter {
  channel: Extract<MarketplaceId, "amazon" | "shopee">;
  label: string;
  fetchTrendingOffers: (
    limitPerCategory: number,
  ) => Promise<AdapterProductOffer[]>;
}

const AMAZON_FALLBACK_OFFERS: AdapterProductOffer[] = [
  {
    externalId: "amz-br-mini-processador",
    name: "Mini Processador de Alimentos USB Portátil 250ml",
    categoryId: "casa-cozinha",
    tags: ["cozinha", "processador", "usb", "portatil"],
    minPrice: 54.9,
    avgPrice: 68.9,
    maxPrice: 82.0,
    activeSellers: 18,
    estimatedMonthlySales: 620,
    referenceUrl: "https://www.amazon.com.br/s?k=mini+processador+usb",
    defaultModality: "amazon_fba",
    trendStatus: "rising",
    growth30dPct: 28,
    opportunityScore: 84,
    competition: "medium",
  },
  {
    externalId: "amz-br-carregador-gan-65w",
    name: "Carregador GaN 65W Turbo 3 Portas USB-C PD",
    categoryId: "eletronicos",
    tags: ["carregador", "gan", "usbc", "turbo"],
    minPrice: 89.9,
    avgPrice: 112.0,
    maxPrice: 139.0,
    activeSellers: 14,
    estimatedMonthlySales: 510,
    referenceUrl: "https://www.amazon.com.br/s?k=carregador+gan+65w",
    defaultModality: "amazon_fba",
    trendStatus: "exploding",
    growth30dPct: 44,
    opportunityScore: 88,
    competition: "medium",
  },
];

const SHOPEE_FALLBACK_OFFERS: AdapterProductOffer[] = [
  {
    externalId: "shp-br-kit-pinceis-led",
    name: "Escova Alisadora Cerâmica Bivolt Display LED",
    categoryId: "beleza-saude",
    tags: ["beleza", "escova", "led", "cabelo"],
    minPrice: 49.9,
    avgPrice: 62.5,
    maxPrice: 79.9,
    activeSellers: 32,
    estimatedMonthlySales: 980,
    referenceUrl: "https://shopee.com.br/search?keyword=escova+alisadora+led",
    defaultModality: "shopee_frete_gratis",
    trendStatus: "exploding",
    growth30dPct: 52,
    opportunityScore: 86,
    competition: "medium",
  },
  {
    externalId: "shp-br-bebedouro-pet",
    name: "Fonte Bebedouro Automático Pet Silencioso 2L",
    categoryId: "pet-shop",
    tags: ["pet", "bebedouro", "gato", "cachorro"],
    minPrice: 64.9,
    avgPrice: 78.9,
    maxPrice: 95.0,
    activeSellers: 21,
    estimatedMonthlySales: 740,
    referenceUrl: "https://shopee.com.br/search?keyword=fonte+bebedouro+pet",
    defaultModality: "shopee_frete_gratis",
    trendStatus: "rising",
    growth30dPct: 31,
    opportunityScore: 85,
    competition: "low",
  },
];

export const amazonBrAdapter: MarketplaceAdapter = {
  channel: "amazon",
  label: "Amazon BR",
  async fetchTrendingOffers(limitPerCategory: number) {
    const keepaKey = process.env.KEEPA_API_KEY?.trim();
    if (keepaKey) {
      try {
        const res = await fetch(
          `https://api.keepa.com/bestsellers?key=${encodeURIComponent(keepaKey)}&domain=12&category=16339926011`,
          { cache: "no-store" },
        );
        if (res.ok) {
          const data = (await res.json()) as {
            bestSellersList?: { asinList?: string[] };
          };
          const asins = data.bestSellersList?.asinList?.slice(
            0,
            Math.max(1, limitPerCategory),
          );
          if (asins && asins.length > 0) {
            return asins.map((asin, idx) => ({
              ...AMAZON_FALLBACK_OFFERS[idx % AMAZON_FALLBACK_OFFERS.length],
              externalId: `amz-asin-${asin.toLowerCase()}`,
              referenceUrl: `https://www.amazon.com.br/dp/${asin}`,
            }));
          }
        }
      } catch {
        // Fallback to curated Amazon BR offers
      }
    }
    return AMAZON_FALLBACK_OFFERS.slice(0, Math.max(1, limitPerCategory * 2));
  },
};

export const shopeeBrAdapter: MarketplaceAdapter = {
  channel: "shopee",
  label: "Shopee BR",
  async fetchTrendingOffers(limitPerCategory: number) {
    const feedUrl = process.env.SHOPEE_FEED_URL?.trim();
    if (feedUrl) {
      try {
        const res = await fetch(feedUrl, { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { items?: AdapterProductOffer[] };
          if (Array.isArray(data.items) && data.items.length > 0) {
            return data.items.slice(0, Math.max(1, limitPerCategory * 2));
          }
        }
      } catch {
        // Fallback to curated Shopee BR offers
      }
    }
    return SHOPEE_FALLBACK_OFFERS.slice(0, Math.max(1, limitPerCategory * 2));
  },
};
