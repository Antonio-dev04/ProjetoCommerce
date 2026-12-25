import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseMlListingPricesResponse } from "../mercadolivre-parser.ts";

describe("parseMlListingPricesResponse", () => {
  it("extracts percentage_fee for gold_special and gold_pro", () => {
    const payload = [
      {
        listing_type_id: "gold_special",
        sale_fee_amount: 12.5,
        sale_fee_details: { percentage_fee: 12.5 },
      },
      {
        listing_type_id: "gold_pro",
        sale_fee_amount: 17.5,
        sale_fee_details: { percentage_fee: 17.5 },
      },
    ];
    assert.deepEqual(parseMlListingPricesResponse(payload, 100), {
      classicPct: 12.5,
      premiumPct: 17.5,
    });
  });

  it("falls back to sale_fee_amount when percentage_fee is missing", () => {
    const payload = [
      { listing_type_id: "gold_special", sale_fee_amount: 14 },
      { listing_type_id: "gold_pro", sale_fee_amount: 19 },
    ];
    assert.deepEqual(parseMlListingPricesResponse(payload, 100), {
      classicPct: 14,
      premiumPct: 19,
    });
  });

  it("returns nulls for empty or non-array payloads", () => {
    assert.deepEqual(parseMlListingPricesResponse(null), {
      classicPct: null,
      premiumPct: null,
    });
    assert.deepEqual(parseMlListingPricesResponse([]), {
      classicPct: null,
      premiumPct: null,
    });
  });
});
