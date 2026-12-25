import type {
  CategoryId,
  ListingModality,
  MarginHealth,
  MarginInput,
  MarginResult,
  MarketplaceId,
  TaxRegime,
} from "@/types/commerce";

export interface FeeRuleVersion {
  version: string;
  effectiveFrom: string;
  modality: ListingModality;
  marketplace: MarketplaceId;
  label: string;
  shortLabel: string;
  description: string;
  categoryCommissions: Record<CategoryId, number>;
  commissionCapBRL?: number;
  minCommissionBRL?: number;
  defaultShippingBRL: number;
}

export const MARKETPLACE_FEE_RULES: Record<ListingModality, FeeRuleVersion> = {
  ml_classico: {
    version: "2026.1",
    effectiveFrom: "2026-01-01",
    modality: "ml_classico",
    marketplace: "mercadolivre",
    label: "Mercado Livre — Clássico",
    shortLabel: "ML Clássico",
    description:
      "Exposição alta, sem parcelamento sem juros. Taxa fixa abaixo de R$ 79.",
    categoryCommissions: {
      "casa-cozinha": 12,
      eletronicos: 11.5,
      "beleza-saude": 13,
      "pet-shop": 12,
      "ferramentas-auto": 12,
    },
    defaultShippingBRL: 19.9,
  },
  ml_premium: {
    version: "2026.1",
    effectiveFrom: "2026-01-01",
    modality: "ml_premium",
    marketplace: "mercadolivre",
    label: "Mercado Livre — Premium",
    shortLabel: "ML Premium",
    description:
      "Exposição máxima com parcelamento sem juros. Taxa fixa abaixo de R$ 79.",
    categoryCommissions: {
      "casa-cozinha": 17,
      eletronicos: 16.5,
      "beleza-saude": 18,
      "pet-shop": 17,
      "ferramentas-auto": 17,
    },
    defaultShippingBRL: 19.9,
  },
  shopee_padrao: {
    version: "2026.1",
    effectiveFrom: "2026-01-01",
    modality: "shopee_padrao",
    marketplace: "shopee",
    label: "Shopee — Comissão Padrão",
    shortLabel: "Shopee Padrão",
    description:
      "14% comissão (teto R$ 100/item) + R$ 4,00 taxa fixa por item vendido.",
    categoryCommissions: {
      "casa-cozinha": 14,
      eletronicos: 14,
      "beleza-saude": 14,
      "pet-shop": 14,
      "ferramentas-auto": 14,
    },
    commissionCapBRL: 100,
    defaultShippingBRL: 0,
  },
  shopee_frete_gratis: {
    version: "2026.1",
    effectiveFrom: "2026-01-01",
    modality: "shopee_frete_gratis",
    marketplace: "shopee",
    label: "Shopee — Programa Frete Grátis Extra",
    shortLabel: "Shopee Frete Grátis",
    description:
      "20% comissão (14% + 6% programa, teto R$ 100/item) + R$ 4,00 taxa fixa por item.",
    categoryCommissions: {
      "casa-cozinha": 20,
      eletronicos: 20,
      "beleza-saude": 20,
      "pet-shop": 20,
      "ferramentas-auto": 20,
    },
    commissionCapBRL: 100,
    defaultShippingBRL: 0,
  },
  amazon_fbm: {
    version: "2026.1",
    effectiveFrom: "2026-01-01",
    modality: "amazon_fbm",
    marketplace: "amazon",
    label: "Amazon BR — FBM (Envio Próprio / DBA)",
    shortLabel: "Amazon FBM",
    description:
      "Comissão por categoria (mín. R$ 1,00) com logística pelo vendedor ou DBA.",
    categoryCommissions: {
      "casa-cozinha": 15,
      eletronicos: 12,
      "beleza-saude": 15,
      "pet-shop": 15,
      "ferramentas-auto": 13,
    },
    minCommissionBRL: 1,
    defaultShippingBRL: 14.5,
  },
  amazon_fba: {
    version: "2026.1",
    effectiveFrom: "2026-01-01",
    modality: "amazon_fba",
    marketplace: "amazon",
    label: "Amazon BR — FBA (Logística Amazon)",
    shortLabel: "Amazon FBA",
    description:
      "Selo Prime com comissão por categoria + tarifa de envio/manuseio FBA.",
    categoryCommissions: {
      "casa-cozinha": 15,
      eletronicos: 12,
      "beleza-saude": 15,
      "pet-shop": 15,
      "ferramentas-auto": 13,
    },
    minCommissionBRL: 1,
    defaultShippingBRL: 16.9,
  },
  tiktok_shop: {
    version: "2026.1",
    effectiveFrom: "2026-01-01",
    modality: "tiktok_shop",
    marketplace: "tiktokshop",
    label: "TikTok Shop BR — Padrão",
    shortLabel: "TikTok Shop",
    description:
      "6% comissão padrão BR + R$ 2,00 taxa fixa por pedido. Use o campo Ads/ACOS para incluir comissão de afiliados/creators.",
    categoryCommissions: {
      "casa-cozinha": 6,
      eletronicos: 6,
      "beleza-saude": 6,
      "pet-shop": 6,
      "ferramentas-auto": 6,
    },
    defaultShippingBRL: 8.5,
  },
  aliexpress_br: {
    version: "2026.1",
    effectiveFrom: "2026-01-01",
    modality: "aliexpress_br",
    marketplace: "aliexpress",
    label: "AliExpress — Vendedor Local BR",
    shortLabel: "AliExpress BR",
    description:
      "8% a 10% comissão por categoria para lojistas brasileiros (estoque nacional).",
    categoryCommissions: {
      "casa-cozinha": 8,
      eletronicos: 8,
      "beleza-saude": 10,
      "pet-shop": 10,
      "ferramentas-auto": 8,
    },
    defaultShippingBRL: 12.0,
  },
  shein_br: {
    version: "2026.1",
    effectiveFrom: "2026-01-01",
    modality: "shein_br",
    marketplace: "shein",
    label: "Shein — Marketplace Nacional",
    shortLabel: "Shein BR",
    description:
      "16% comissão padrão para vendedores locais no Brasil + coparticipação estimada de envio.",
    categoryCommissions: {
      "casa-cozinha": 16,
      eletronicos: 16,
      "beleza-saude": 16,
      "pet-shop": 16,
      "ferramentas-auto": 16,
    },
    defaultShippingBRL: 9.9,
  },
  temu_br: {
    version: "2026.1",
    effectiveFrom: "2026-01-01",
    modality: "temu_br",
    marketplace: "temu",
    label: "Temu — Local Seller BR",
    shortLabel: "Temu BR",
    description:
      "Comissão promocional estimada de 5% para sellers locais no Brasil + tarifa logística de envio.",
    categoryCommissions: {
      "casa-cozinha": 5,
      eletronicos: 5,
      "beleza-saude": 5,
      "pet-shop": 5,
      "ferramentas-auto": 5,
    },
    defaultShippingBRL: 11.9,
  },
};

export const DEFAULT_TAX_RATES: Record<TaxRegime, number> = {
  mei: 0,
  simples: 6,
  presumido: 11.33,
};

export function estimateFixedFee(
  modality: ListingModality,
  salePrice: number,
): number {
  if (salePrice <= 0) return 0;

  if (modality === "ml_classico" || modality === "ml_premium") {
    if (salePrice < 29) return 6.0;
    if (salePrice < 50) return 6.25;
    if (salePrice < 79) return 6.5;
    return 0;
  }

  if (modality === "shopee_padrao" || modality === "shopee_frete_gratis") {
    return 4.0;
  }

  if (modality === "tiktok_shop") {
    return 2.0;
  }

  return 0;
}

export function estimateAutoShipping(
  modality: ListingModality,
  salePrice: number,
): number {
  const rule = MARKETPLACE_FEE_RULES[modality];
  if (modality === "ml_classico" || modality === "ml_premium") {
    // No Mercado Livre, frete grátis obrigatório para vendedor a partir de R$ 79
    return salePrice >= 79 ? rule.defaultShippingBRL : 0;
  }
  return rule.defaultShippingBRL;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function resolveHealth(netMarginPct: number, netProfit: number): MarginHealth {
  if (netProfit <= 0) return "prejuizo";
  if (netMarginPct >= 22) return "excelente";
  if (netMarginPct >= 12) return "saudavel";
  return "apertada";
}

function solvePriceForTargetMargin(
  input: MarginInput,
  targetMarginPct: number,
  feeRules?: Partial<Record<ListingModality, FeeRuleVersion>>,
): number | null {
  const fixedBaseCosts =
    Math.max(0, input.unitCost) + Math.max(0, input.packagingCost);
  const effectiveTaxPct =
    input.taxRegime === "mei" ? 0 : Math.max(0, input.taxRatePct);
  const adsPct = Math.max(0, input.adsAcosPct);
  const rule = feeRules?.[input.modality] ?? MARKETPLACE_FEE_RULES[input.modality];
  const commissionPct = rule.categoryCommissions[input.categoryId];

  const totalVariablePct =
    commissionPct + effectiveTaxPct + adsPct + targetMarginPct;
  if (totalVariablePct >= 95) {
    return null;
  }

  // Busca binária robusta que respeita faixas de taxa fixa (ML < 79) e teto de comissão (Shopee R$ 100)
  let low = Math.max(1, fixedBaseCosts);
  let high = Math.max(500, fixedBaseCosts * 15 + 500);

  const evalDelta = (candidatePrice: number): number => {
    const res = calculateMarginCore(
      {
        ...input,
        salePrice: candidatePrice,
      },
      feeRules,
    );
    const desiredProfit = (candidatePrice * targetMarginPct) / 100;
    return res.netProfit - desiredProfit;
  };

  while (evalDelta(high) < 0 && high < 50000) {
    high *= 2;
  }
  if (evalDelta(high) < 0) return null;

  for (let i = 0; i < 45; i++) {
    const mid = (low + high) / 2;
    if (evalDelta(mid) >= 0) {
      high = mid;
    } else {
      low = mid;
    }
  }

  return round2(high);
}

function calculateMarginCore(
  input: MarginInput,
  feeRules?: Partial<Record<ListingModality, FeeRuleVersion>>,
) {
  const rule = feeRules?.[input.modality] ?? MARKETPLACE_FEE_RULES[input.modality];
  const salePrice = Math.max(0, input.salePrice);
  const unitCost = Math.max(0, input.unitCost);
  const packagingCost = Math.max(0, input.packagingCost);
  const shippingCost = input.useAutoShipping
    ? estimateAutoShipping(input.modality, salePrice)
    : Math.max(0, input.shippingCost);

  const commissionRatePct = rule.categoryCommissions[input.categoryId];
  const rawCommission = (salePrice * commissionRatePct) / 100;

  let commissionValue = rawCommission;
  let commissionCapped = false;

  if (
    typeof rule.commissionCapBRL === "number" &&
    commissionValue > rule.commissionCapBRL
  ) {
    commissionValue = rule.commissionCapBRL;
    commissionCapped = true;
  }
  if (
    typeof rule.minCommissionBRL === "number" &&
    salePrice > 0 &&
    commissionValue < rule.minCommissionBRL
  ) {
    commissionValue = rule.minCommissionBRL;
  }

  const fixedFeeValue = estimateFixedFee(input.modality, salePrice);
  const effectiveTaxRatePct =
    input.taxRegime === "mei" ? 0 : Math.max(0, input.taxRatePct);
  const taxValue = (salePrice * effectiveTaxRatePct) / 100;
  const adsValue = (salePrice * Math.max(0, input.adsAcosPct)) / 100;

  const totalDeductions =
    unitCost +
    packagingCost +
    shippingCost +
    commissionValue +
    fixedFeeValue +
    taxValue +
    adsValue;

  const netProfit = salePrice - totalDeductions;
  const netMarginPct = salePrice > 0 ? (netProfit / salePrice) * 100 : 0;
  const investedBase = unitCost + packagingCost;
  const roiPct = investedBase > 0 ? (netProfit / investedBase) * 100 : 0;

  return {
    rule,
    salePrice,
    unitCost,
    packagingCost,
    shippingCost,
    commissionRatePct,
    commissionValue,
    commissionCapped,
    fixedFeeValue,
    effectiveTaxRatePct,
    taxValue,
    adsValue,
    totalDeductions,
    netProfit,
    netMarginPct,
    roiPct,
  };
}

export function calculateMargin(
  input: MarginInput,
  feeRules?: Partial<Record<ListingModality, FeeRuleVersion>>,
): MarginResult {
  const core = calculateMarginCore(input, feeRules);
  const targetMarginPct = input.targetMarginPct ?? 20;

  const breakevenPrice = solvePriceForTargetMargin(input, 0, feeRules) ?? 0;
  const suggestedPriceForTargetMargin = solvePriceForTargetMargin(
    input,
    targetMarginPct,
    feeRules,
  );

  return {
    modality: input.modality,
    marketplace: core.rule.marketplace,
    modalityLabel: core.rule.label,
    salePrice: round2(core.salePrice),
    unitCost: round2(core.unitCost),
    commissionRatePct: core.commissionRatePct,
    commissionValue: round2(core.commissionValue),
    commissionCapped: core.commissionCapped,
    fixedFeeValue: round2(core.fixedFeeValue),
    shippingCost: round2(core.shippingCost),
    packagingCost: round2(core.packagingCost),
    taxRatePct: core.effectiveTaxRatePct,
    taxValue: round2(core.taxValue),
    adsValue: round2(core.adsValue),
    totalDeductions: round2(core.totalDeductions),
    netProfit: round2(core.netProfit),
    netMarginPct: round2(core.netMarginPct),
    roiPct: round2(core.roiPct),
    breakevenPrice: round2(breakevenPrice),
    suggestedPriceForTargetMargin,
    targetMarginPct,
    health: resolveHealth(core.netMarginPct, core.netProfit),
  };
}

export function compareAllChannels(
  baseInput: Omit<MarginInput, "modality" | "shippingCost" | "useAutoShipping"> & {
    customShippingByModality?: Partial<Record<ListingModality, number>>;
  },
  feeRules?: Partial<Record<ListingModality, FeeRuleVersion>>,
): MarginResult[] {
  const modalities: ListingModality[] = [
    "ml_classico",
    "ml_premium",
    "shopee_padrao",
    "shopee_frete_gratis",
    "amazon_fbm",
    "amazon_fba",
    "tiktok_shop",
    "aliexpress_br",
    "shein_br",
    "temu_br",
  ];

  return modalities.map((modality) => {
    const override = baseInput.customShippingByModality?.[modality];
    return calculateMargin(
      {
        ...baseInput,
        modality,
        shippingCost: override ?? 0,
        useAutoShipping: typeof override !== "number",
      },
      feeRules,
    );
  });
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function formatPct(value: number): string {
  return `${value.toFixed(1).replace(".", ",")}%`;
}
