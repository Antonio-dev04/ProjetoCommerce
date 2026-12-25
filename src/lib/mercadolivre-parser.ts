interface MlListingPriceItem {
  listing_type_id?: string;
  sale_fee_amount?: number;
  sale_fee_details?: {
    percentage_fee?: number;
  };
}

export function parseMlListingPricesResponse(
  payload: unknown,
  referencePrice = 100,
): { classicPct: number | null; premiumPct: number | null } {
  if (!Array.isArray(payload)) {
    return { classicPct: null, premiumPct: null };
  }

  const extractPct = (listingTypeId: string): number | null => {
    const entry = payload.find(
      (item): item is MlListingPriceItem =>
        Boolean(item) &&
        typeof item === "object" &&
        (item as MlListingPriceItem).listing_type_id === listingTypeId,
    );
    if (!entry) return null;

    const pct = entry.sale_fee_details?.percentage_fee;
    if (typeof pct === "number" && Number.isFinite(pct) && pct > 0) {
      return Number(pct.toFixed(2));
    }

    const amount = entry.sale_fee_amount;
    if (
      typeof amount === "number" &&
      Number.isFinite(amount) &&
      amount > 0 &&
      referencePrice > 0
    ) {
      return Number(((amount / referencePrice) * 100).toFixed(2));
    }

    return null;
  };

  return {
    classicPct: extractPct("gold_special"),
    premiumPct: extractPct("gold_pro"),
  };
}
