import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateMargin,
  compareAllChannels,
  estimateFixedFee,
} from "../margin-engine.ts";

describe("margin-engine", () => {
  it("aplica faixas corretas de taxa fixa do Mercado Livre", () => {
    assert.equal(estimateFixedFee("ml_classico", 25), 6.0);
    assert.equal(estimateFixedFee("ml_classico", 45), 6.25);
    assert.equal(estimateFixedFee("ml_classico", 69.9), 6.5);
    assert.equal(estimateFixedFee("ml_classico", 79), 0);
    assert.equal(estimateFixedFee("ml_premium", 120), 0);
  });

  it("aplica taxa fixa de R$ 4 e teto de R$ 100 de comissão na Shopee", () => {
    const res = calculateMargin({
      modality: "shopee_frete_gratis",
      categoryId: "eletronicos",
      salePrice: 700,
      unitCost: 350,
      packagingCost: 5,
      shippingCost: 0,
      taxRegime: "simples",
      taxRatePct: 6,
      adsAcosPct: 3,
    });

    assert.equal(res.commissionCapped, true);
    assert.equal(res.commissionValue, 100);
    assert.equal(res.fixedFeeValue, 4);
    assert.equal(res.taxValue, 42);
    assert.equal(res.adsValue, 21);
    assert.equal(res.netProfit, 178);
  });

  it("calcula break-even e preço sugerido consistentes para margem alvo de 20%", () => {
    const input = {
      modality: "ml_classico" as const,
      categoryId: "casa-cozinha" as const,
      salePrice: 64.9,
      unitCost: 22,
      packagingCost: 2.5,
      shippingCost: 0,
      useAutoShipping: true,
      taxRegime: "simples" as const,
      taxRatePct: 6,
      adsAcosPct: 4,
      targetMarginPct: 20,
    };

    const res = calculateMargin(input);
    assert.ok(res.breakevenPrice > 24.5);
    assert.ok(res.suggestedPriceForTargetMargin !== null);

    const checkBreakeven = calculateMargin({
      ...input,
      salePrice: res.breakevenPrice,
    });
    assert.ok(
      Math.abs(checkBreakeven.netProfit) < 0.25,
      `Expected ~0 profit at breakeven, got ${checkBreakeven.netProfit}`,
    );

    const checkTarget = calculateMargin({
      ...input,
      salePrice: res.suggestedPriceForTargetMargin!,
    });
    assert.ok(
      Math.abs(checkTarget.netMarginPct - 20) < 0.5,
      `Expected ~20% margin, got ${checkTarget.netMarginPct}%`,
    );
  });

  it("zera alíquota variável quando regime tributário é MEI", () => {
    const res = calculateMargin({
      modality: "amazon_fba",
      categoryId: "pet-shop",
      salePrice: 99.9,
      unitCost: 34,
      packagingCost: 2,
      shippingCost: 16.9,
      taxRegime: "mei",
      taxRatePct: 8,
      adsAcosPct: 5,
    });

    assert.equal(res.taxRatePct, 0);
    assert.equal(res.taxValue, 0);
    assert.ok(res.netProfit > 0);
  });

  it("calcula corretamente taxas de TikTok Shop, AliExpress, Shein e Temu", () => {
    const tiktok = calculateMargin({
      modality: "tiktok_shop",
      categoryId: "beleza-saude",
      salePrice: 100,
      unitCost: 35,
      packagingCost: 2,
      shippingCost: 0,
      useAutoShipping: true,
      taxRegime: "simples",
      taxRatePct: 6,
      adsAcosPct: 10, // inclui comissão de afiliado/creator
    });
    assert.equal(tiktok.commissionValue, 6);
    assert.equal(tiktok.fixedFeeValue, 2);
    assert.ok(tiktok.netProfit > 0);

    const shein = calculateMargin({
      modality: "shein_br",
      categoryId: "casa-cozinha",
      salePrice: 100,
      unitCost: 35,
      packagingCost: 2,
      shippingCost: 9.9,
      taxRegime: "simples",
      taxRatePct: 6,
      adsAcosPct: 0,
    });
    assert.equal(shein.commissionValue, 16);
    assert.equal(shein.fixedFeeValue, 0);

    const temu = calculateMargin({
      modality: "temu_br",
      categoryId: "eletronicos",
      salePrice: 100,
      unitCost: 35,
      packagingCost: 2,
      shippingCost: 11.9,
      taxRegime: "mei",
      taxRatePct: 0,
      adsAcosPct: 0,
    });
    assert.equal(temu.commissionValue, 5);
  });

  it("compara as 10 modalidades dos 7 marketplaces lado a lado", () => {
    const comparison = compareAllChannels({
      categoryId: "casa-cozinha",
      salePrice: 89.9,
      unitCost: 28,
      packagingCost: 2.5,
      taxRegime: "simples",
      taxRatePct: 6,
      adsAcosPct: 4,
    });

    assert.equal(comparison.length, 10);
    const marketplaces = new Set(comparison.map((c) => c.marketplace));
    assert.deepEqual(
      [...marketplaces].sort(),
      [
        "aliexpress",
        "amazon",
        "mercadolivre",
        "shein",
        "shopee",
        "temu",
        "tiktokshop",
      ],
    );
  });
});
