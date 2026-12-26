import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  amazonBrAdapter,
  shopeeBrAdapter,
} from "../marketplace-adapters-core.ts";

describe("marketplace-adapters", () => {
  it("normalizes Amazon BR fallback offers with valid price bounds", async () => {
    const offers = await amazonBrAdapter.fetchTrendingOffers(1);
    assert.ok(offers.length >= 1);
    for (const offer of offers) {
      assert.equal(offer.defaultModality, "amazon_fba");
      assert.ok(offer.minPrice <= offer.avgPrice);
      assert.ok(offer.avgPrice <= offer.maxPrice);
      assert.ok(offer.opportunityScore >= 0 && offer.opportunityScore <= 100);
    }
  });

  it("normalizes Shopee BR fallback offers with valid price bounds", async () => {
    const offers = await shopeeBrAdapter.fetchTrendingOffers(1);
    assert.ok(offers.length >= 1);
    for (const offer of offers) {
      assert.equal(offer.defaultModality, "shopee_frete_gratis");
      assert.ok(offer.minPrice <= offer.avgPrice);
      assert.ok(offer.avgPrice <= offer.maxPrice);
      assert.ok(offer.estimatedMonthlySales > 0);
    }
  });
});
