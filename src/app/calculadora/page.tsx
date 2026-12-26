"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Info, Lock, Save, Sparkles, Trophy } from "lucide-react";
import { CATEGORIES } from "@/data/seed";
import {
  DEFAULT_TAX_RATES,
  MARKETPLACE_FEE_RULES,
  calculateMargin,
  compareAllChannels,
  estimateAutoShipping,
  formatBRL,
  formatPct,
  type FeeRuleVersion,
} from "@/lib/margin-engine";
import { useWorkspace } from "@/context/WorkspaceContext";
import { trackEvent } from "@/lib/analytics";
import {
  MarginHealthBadge,
  MarketplaceBadge,
} from "@/components/MarketplaceBadge";
import {
  ConfirmPulseButton,
  GlideTabs,
  RubberBandContainer,
  SkeletonBlock,
  SkeletonHandoff,
  SquashToggle,
  VelocitySlider,
} from "@/components/ui";
import type {
  CategoryId,
  ListingModality,
  RadarProduct,
  TaxRegime,
} from "@/types/commerce";

const GUEST_FREE_MODALITIES = new Set<ListingModality>([
  "ml_classico",
  "shopee_padrao",
]);

const MODALITIES: ListingModality[] = [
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

const TAX_REGIME_TABS: { value: TaxRegime; label: string }[] = [
  { value: "mei", label: "MEI (0%)" },
  { value: "simples", label: "Simples" },
  { value: "presumido", label: "Presumido" },
];

function CalculatorSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <SkeletonBlock className="h-7 w-72 rounded-lg" />
          <SkeletonBlock className="h-4 w-96 rounded-md" />
        </div>
        <SkeletonBlock className="h-10 w-36 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
          <SkeletonBlock className="h-10 w-full rounded-xl" />
          <div className="grid grid-cols-2 gap-3">
            <SkeletonBlock className="h-10 rounded-xl" />
            <SkeletonBlock className="h-10 rounded-xl" />
          </div>
          <SkeletonBlock className="h-16 w-full rounded-xl" />
          <SkeletonBlock className="h-12 w-full rounded-xl" />
        </div>
        <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <SkeletonBlock key={i} className="h-20 rounded-xl" />
            ))}
          </div>
          <SkeletonBlock className="h-4 w-full rounded-full" />
          <SkeletonBlock className="h-40 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

function CalculadoraContent() {
  const searchParams = useSearchParams();
  const {
    hydrated,
    authenticated,
    saveSimulation,
    defaultTaxRegime,
    defaultTaxRatePct,
    setDefaultTax,
  } = useWorkspace();

  const [products, setProducts] = useState<RadarProduct[]>([]);
  const [feeRules, setFeeRules] = useState<
    Record<ListingModality, FeeRuleVersion>
  >(MARKETPLACE_FEE_RULES);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/products?limit=100", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetch("/api/fee-rules", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ]).then(([prodData, feeData]) => {
      if (!active) return;
      if (Array.isArray(prodData?.items)) {
        setProducts(prodData.items as RadarProduct[]);
      }
      if (feeData?.rules) {
        setFeeRules(feeData.rules as Record<ListingModality, FeeRuleVersion>);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [productName, setProductName] = useState("Produto personalizado");
  const [modality, setModality] = useState<ListingModality>("ml_classico");
  const [categoryId, setCategoryId] = useState<CategoryId>("casa-cozinha");
  const [salePrice, setSalePrice] = useState<number>(64.9);
  const [unitCost, setUnitCost] = useState<number>(17.5);
  const [packagingCost, setPackagingCost] = useState<number>(2.5);
  const [useAutoShipping, setUseAutoShipping] = useState<boolean>(true);
  const [manualShipping, setManualShipping] = useState<number>(0);
  const [taxRegime, setTaxRegime] = useState<TaxRegime>(defaultTaxRegime);
  const [taxRatePct, setTaxRatePct] = useState<number>(defaultTaxRatePct);
  const [adsAcosPct, setAdsAcosPct] = useState<number>(4);
  const [targetMarginPct, setTargetMarginPct] = useState<number>(20);

  // Sync query params (?produto=...&custo=...) — requires login
  useEffect(() => {
    if (!authenticated) return;
    const prodId = searchParams.get("produto");
    const customCost = searchParams.get("custo");
    if (prodId) {
      const prod = products.find((p) => p.id === prodId);
      if (prod) {
        setSelectedProductId(prod.id);
        setProductName(prod.name);
        setCategoryId(prod.categoryId);
        setSalePrice(prod.avgSalePrice);
        setUnitCost(
          customCost && !Number.isNaN(Number(customCost))
            ? Number(customCost)
            : prod.estimatedWholesaleCost,
        );
        const primaryOffer = prod.offers.find(
          (o) => o.marketplace === prod.primaryMarketplace,
        );
        if (primaryOffer) {
          setModality(primaryOffer.defaultModality);
        }
      }
    }
  }, [searchParams, authenticated, products]);

  useEffect(() => {
    if (!authenticated && !GUEST_FREE_MODALITIES.has(modality)) {
      setModality("ml_classico");
    }
  }, [authenticated, modality]);

  const handleSelectSeedProduct = (prodId: string) => {
    setSelectedProductId(prodId);
    const prod = products.find((p) => p.id === prodId);
    if (!prod) return;
    setProductName(prod.name);
    setCategoryId(prod.categoryId);
    setSalePrice(prod.avgSalePrice);
    setUnitCost(prod.estimatedWholesaleCost);
    const primaryOffer = prod.offers.find(
      (o) => o.marketplace === prod.primaryMarketplace,
    );
    if (primaryOffer) {
      setModality(primaryOffer.defaultModality);
    }
  };

  const handleRegimeChange = (nextRegime: TaxRegime) => {
    const nextRate = DEFAULT_TAX_RATES[nextRegime];
    setTaxRegime(nextRegime);
    setTaxRatePct(nextRate);
    setDefaultTax(nextRegime, nextRate);
  };

  const autoShippingPreview = estimateAutoShipping(modality, salePrice);
  const activeRule = feeRules[modality] ?? MARKETPLACE_FEE_RULES[modality];

  const inputPayload = useMemo(
    () => ({
      modality,
      categoryId,
      salePrice,
      unitCost,
      packagingCost,
      shippingCost: manualShipping,
      useAutoShipping,
      taxRegime,
      taxRatePct,
      adsAcosPct,
      targetMarginPct,
    }),
    [
      modality,
      categoryId,
      salePrice,
      unitCost,
      packagingCost,
      manualShipping,
      useAutoShipping,
      taxRegime,
      taxRatePct,
      adsAcosPct,
      targetMarginPct,
    ],
  );

  const result = useMemo(
    () => calculateMargin(inputPayload, feeRules),
    [inputPayload, feeRules],
  );

  const comparison = useMemo(
    () =>
      compareAllChannels(
        {
          categoryId,
          salePrice,
          unitCost,
          packagingCost,
          taxRegime,
          taxRatePct,
          adsAcosPct,
          targetMarginPct,
        },
        feeRules,
      ),
    [
      categoryId,
      salePrice,
      unitCost,
      packagingCost,
      taxRegime,
      taxRatePct,
      adsAcosPct,
      targetMarginPct,
      feeRules,
    ],
  );

  const bestChannelModality = useMemo(() => {
    const sorted = [...comparison].sort((a, b) => b.netProfit - a.netProfit);
    return sorted[0]?.modality;
  }, [comparison]);

  const handleSave = () => {
    const ok = saveSimulation({
      productId: selectedProductId || undefined,
      productName: productName.trim() || "Simulação sem título",
      input: inputPayload,
      result,
    });
    if (ok) {
      trackEvent("margin_simulation_saved", {
        modality,
        categoryId,
        netMarginPct: result.netMarginPct,
      });
    }
  };

  // Breakdown segments for visual bar
  const breakdownSegments = useMemo(() => {
    const base = Math.max(result.salePrice, 1);
    const items = [
      {
        label: "Produto + Embalagem",
        value: result.unitCost + result.packagingCost,
        color: "bg-stone-700",
      },
      {
        label: "Comissão + Taxa Fixa",
        value: result.commissionValue + result.fixedFeeValue,
        color: "bg-amber-500",
      },
      {
        label: "Frete",
        value: result.shippingCost,
        color: "bg-sky-500",
      },
      {
        label: "Impostos + Ads",
        value: result.taxValue + result.adsValue,
        color: "bg-purple-500",
      },
      {
        label: "Lucro Líquido",
        value: Math.max(0, result.netProfit),
        color: "bg-emerald-500",
      },
    ];
    return items.map((item) => ({
      ...item,
      pct: Math.min(100, (item.value / base) * 100),
    }));
  }, [result]);

  return (
    <SkeletonHandoff ready={hydrated} skeleton={<CalculatorSkeleton />}>
      <div className="space-y-6">
        {/* Header with Pulse-to-Confirm Save Button */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl text-violet-950 tracking-wide">
              CALCULADORA
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              Taxas atualizadas v2026.1 e comparativo multicanal instantâneo.
            </p>
          </div>

          {authenticated ? (
            <ConfirmPulseButton
              onConfirm={handleSave}
              idleLabel="Salvar Simulação"
              confirmedLabel="Simulação salva!"
              idleIcon={<Save className="h-4 w-4" />}
              className="bg-stone-900 hover:bg-stone-800 text-white shrink-0"
            />
          ) : (
            <Link
              href="/login"
              className="pc-pressable inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold shrink-0"
            >
              <Lock className="h-3.5 w-3.5" />
              Entrar para salvar
            </Link>
          )}
        </div>

        {/* Quick Load Product Bar */}
        <div className="bg-violet-50/70 border border-violet-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-violet-900 shrink-0">
            <Sparkles className="h-4 w-4 text-violet-700" />
            Preencher com produto do Radar:
          </div>
          {authenticated ? (
            <select
              value={selectedProductId}
              onChange={(e) => handleSelectSeedProduct(e.target.value)}
              className="flex-1 px-3 py-2 text-xs font-medium rounded-xl border border-violet-200 bg-white text-stone-800"
            >
              <option value="">
                Selecionar um produto em alta (opcional)...
              </option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — Venda {formatBRL(p.avgSalePrice)} / Atacado{" "}
                  {formatBRL(p.estimatedWholesaleCost)}
                </option>
              ))}
            </select>
          ) : (
            <div className="flex-1 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-stone-500">
                Disponível para contas cadastradas (grátis).
              </span>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:underline"
              >
                <Lock className="h-3.5 w-3.5" />
                Entrar para carregar do Radar →
              </Link>
            </div>
          )}
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Inputs */}
          <section className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Nome do Produto / SKU
              </label>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-violet-500/15 focus:border-violet-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Marketplace & Modalidade
                </label>
                <select
                  value={modality}
                  onChange={(e) => {
                    const next = e.target.value as ListingModality;
                    if (!authenticated && !GUEST_FREE_MODALITIES.has(next)) {
                      return;
                    }
                    setModality(next);
                  }}
                  className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-stone-200 bg-white"
                >
                  {MODALITIES.map((m) => {
                    const locked =
                      !authenticated && !GUEST_FREE_MODALITIES.has(m);
                    return (
                      <option key={m} value={m} disabled={locked}>
                        {MARKETPLACE_FEE_RULES[m].label}
                        {locked ? " 🔒 (Requer conta)" : ""}
                      </option>
                    );
                  })}
                </select>
                {!authenticated && (
                  <p className="text-[11px] text-stone-400 mt-1">
                    Visitantes simulam ML Clássico e Shopee Padrão.{" "}
                    <Link
                      href="/login"
                      className="text-violet-700 font-semibold hover:underline"
                    >
                      Crie sua conta grátis
                    </Link>{" "}
                    para liberar todos os 7 canais.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Categoria (define comissão)
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value as CategoryId)}
                  className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-stone-200 bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.shortName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <p className="text-[11px] text-stone-500 bg-stone-50 rounded-lg px-3 py-2 border border-stone-100 flex items-start gap-2">
              <Info className="h-3.5 w-3.5 text-violet-500 shrink-0 mt-0.5" />
              <span>{activeRule.description}</span>
            </p>

            {/* Price & Cost */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Preço de Venda (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.10"
                  value={salePrice}
                  onChange={(e) => setSalePrice(Number(e.target.value) || 0)}
                  className="w-full px-3.5 py-2 text-sm font-semibold tabular-nums rounded-xl border border-stone-200 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Custo Fornecedor (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.10"
                  value={unitCost}
                  onChange={(e) => setUnitCost(Number(e.target.value) || 0)}
                  className="w-full px-3.5 py-2 text-sm font-semibold tabular-nums rounded-xl border border-stone-200 focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>

            {/* Packaging & Shipping (SquashToggle for Auto Shipping) */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Embalagem / Insumos (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.50"
                  value={packagingCost}
                  onChange={(e) =>
                    setPackagingCost(Number(e.target.value) || 0)
                  }
                  className="w-full px-3.5 py-2 text-sm tabular-nums rounded-xl border border-stone-200 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5 gap-2">
                  <label className="text-xs font-semibold text-stone-700 truncate">
                    Frete / Envio (R$)
                  </label>
                  <SquashToggle
                    id="auto-shipping-toggle"
                    size="sm"
                    checked={useAutoShipping}
                    onChange={(next) => {
                      setUseAutoShipping(next);
                      if (!next) {
                        setManualShipping(autoShippingPreview);
                      }
                    }}
                    label="Auto"
                  />
                </div>
                <input
                  type="number"
                  min={0}
                  step="0.50"
                  disabled={useAutoShipping}
                  value={useAutoShipping ? autoShippingPreview : manualShipping}
                  onChange={(e) =>
                    setManualShipping(Number(e.target.value) || 0)
                  }
                  className="w-full px-3.5 py-2 text-sm tabular-nums rounded-xl border border-stone-200 disabled:bg-stone-50 disabled:text-stone-500"
                />
              </div>
            </div>

            {/* Tax Regime GlideTabs + Imposto & Ads */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Regime Fiscal
                </label>
                <GlideTabs
                  options={TAX_REGIME_TABS}
                  value={taxRegime}
                  onChange={handleRegimeChange}
                  ariaLabel="Selecionar regime fiscal"
                  size="sm"
                  fullWidth
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Imposto (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    step="0.5"
                    disabled={taxRegime === "mei"}
                    value={taxRegime === "mei" ? 0 : taxRatePct}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      setTaxRatePct(val);
                      setDefaultTax(taxRegime, val);
                    }}
                    className="w-full px-3 py-2 text-sm tabular-nums rounded-xl border border-stone-200 disabled:bg-stone-50 disabled:text-stone-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Ads / ACOS (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step="0.5"
                    value={adsAcosPct}
                    onChange={(e) => setAdsAcosPct(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm tabular-nums rounded-xl border border-stone-200"
                  />
                </div>
              </div>
            </div>

            {/* Target Margin Velocity-Tilt Slider */}
            <div className="pt-2 border-t border-stone-100">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-stone-700">
                  Margem Líquida Alvo (para preço sugerido)
                </span>
                <span className="font-bold text-violet-700 tabular-nums">
                  {targetMarginPct}%
                </span>
              </div>
              <VelocitySlider
                min={5}
                max={45}
                step={1}
                value={targetMarginPct}
                onChange={setTargetMarginPct}
                ariaLabel="Margem líquida alvo em porcentagem"
              />
            </div>
          </section>

          {/* Right: Results & Breakdown */}
          <section className="lg:col-span-7 space-y-5">
            {/* Primary Result Card */}
            <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MarketplaceBadge marketplace={result.marketplace} />
                  <span className="text-xs font-medium text-stone-500">
                    {activeRule.shortLabel}
                  </span>
                </div>
                <MarginHealthBadge health={result.health} />
              </div>

              {/* 4 KPI Numbers */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div
                  className={`rounded-xl p-3.5 border transition-colors duration-150 ${
                    result.netProfit > 0
                      ? "bg-emerald-50/70 border-emerald-200"
                      : "bg-rose-50/70 border-rose-200"
                  }`}
                >
                  <div className="text-[11px] font-medium text-stone-600">
                    Lucro Líquido / un.
                  </div>
                  <div
                    className={`text-xl font-bold tabular-nums mt-1 ${
                      result.netProfit > 0
                        ? "text-emerald-700"
                        : "text-rose-700"
                    }`}
                  >
                    {formatBRL(result.netProfit)}
                  </div>
                </div>

                <div className="rounded-xl bg-stone-50 border border-stone-200/80 p-3.5">
                  <div className="text-[11px] font-medium text-stone-500">
                    Margem Líquida
                  </div>
                  <div className="text-xl font-bold text-stone-900 tabular-nums mt-1">
                    {formatPct(result.netMarginPct)}
                  </div>
                </div>

                <div className="rounded-xl bg-stone-50 border border-stone-200/80 p-3.5">
                  <div className="text-[11px] font-medium text-stone-500">
                    ROI sobre Custo
                  </div>
                  <div className="text-xl font-bold text-stone-900 tabular-nums mt-1">
                    {formatPct(result.roiPct)}
                  </div>
                </div>

                <div className="rounded-xl bg-violet-50/70 border border-violet-200/80 p-3.5">
                  <div className="text-[11px] font-medium text-violet-800">
                    Preço p/ {result.targetMarginPct}% margem
                  </div>
                  <div className="text-xl font-bold text-violet-700 tabular-nums mt-1">
                    {result.suggestedPriceForTargetMargin !== null
                      ? formatBRL(result.suggestedPriceForTargetMargin)
                      : "Inviável"}
                  </div>
                </div>
              </div>

              {/* Visual Composition Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-stone-500">
                  <span>Composição do Preço de Venda</span>
                  <span className="tabular-nums">
                    Break-even (lucro zero):{" "}
                    <strong className="text-stone-800">
                      {formatBRL(result.breakevenPrice)}
                    </strong>
                  </span>
                </div>
                <div className="h-3.5 w-full rounded-full bg-stone-100 overflow-hidden flex">
                  {breakdownSegments.map((seg) => (
                    <div
                      key={seg.label}
                      className={`${seg.color} h-full transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]`}
                      style={{ width: `${seg.pct}%` }}
                      title={`${seg.label}: ${formatBRL(seg.value)}`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-stone-600">
                  {breakdownSegments.map((seg) => (
                    <span
                      key={seg.label}
                      className="inline-flex items-center gap-1.5"
                    >
                      <span className={`h-2 w-2 rounded-full ${seg.color}`} />
                      {seg.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Detailed Deductions Statement */}
              <div className="border-t border-stone-100 pt-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-stone-600">Preço de Venda Bruto</span>
                  <span className="font-semibold text-stone-900 tabular-nums">
                    {formatBRL(result.salePrice)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">
                    (-) Comissão Marketplace ({result.commissionRatePct}%
                    {result.commissionCapped ? " • Teto R$ 100 aplicado" : ""})
                  </span>
                  <span className="text-rose-700 tabular-nums">
                    - {formatBRL(result.commissionValue)}
                  </span>
                </div>
                {result.fixedFeeValue > 0 && (
                  <div className="flex justify-between">
                    <span className="text-stone-600">
                      (-) Taxa Fixa por Item Vendido
                    </span>
                    <span className="text-rose-700 tabular-nums">
                      - {formatBRL(result.fixedFeeValue)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-stone-600">
                    (-) Frete / Tarifa Logística
                  </span>
                  <span className="text-rose-700 tabular-nums">
                    - {formatBRL(result.shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">
                    (-) Custo Produto + Embalagem
                  </span>
                  <span className="text-rose-700 tabular-nums">
                    - {formatBRL(result.unitCost + result.packagingCost)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">
                    (-) Impostos ({result.taxRatePct}%) + Ads ({adsAcosPct}%)
                  </span>
                  <span className="text-rose-700 tabular-nums">
                    - {formatBRL(result.taxValue + result.adsValue)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-stone-200 font-bold text-sm">
                  <span className="text-stone-900">(=) Lucro Líquido Real</span>
                  <span
                    className={`tabular-nums ${
                      result.netProfit > 0
                        ? "text-emerald-700"
                        : "text-rose-700"
                    }`}
                  >
                    {formatBRL(result.netProfit)}
                  </span>
                </div>
              </div>

              {result.netProfit <= 0 && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Atenção: neste preço você terá prejuízo. O preço mínimo para
                    empatar (break-even) é{" "}
                    <strong>{formatBRL(result.breakevenPrice)}</strong>.
                  </span>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Side-by-Side 3-Marketplace Comparison Table (Frequency of use: instant row select) */}
        <section className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-stone-900">
              Comparativo Lado a Lado — Onde este produto dá mais lucro?
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Mesmo preço de venda ({formatBRL(salePrice)}) e custo (
              {formatBRL(unitCost)}) simulados automaticamente nas{" "}
              {comparison.length} modalidades. Clique em uma linha para
              selecioná-la acima.
            </p>
          </div>

          <div className="relative">
          <RubberBandContainer>
            <table className="w-full min-w-[680px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500">
                  <th className="py-2.5 pr-4 font-semibold">
                    Canal / Modalidade
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-right">
                    Comissão
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-right">
                    Taxa Fixa
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-right">
                    Frete Auto
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-right">
                    Lucro Líquido
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-right">
                    Margem
                  </th>
                  <th className="py-2.5 pl-3 font-semibold text-right">
                    Break-even
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {comparison.map((row) => {
                  const isBest = row.modality === bestChannelModality;
                  const isSelected = row.modality === modality;
                  const isLockedRow =
                    !authenticated && !GUEST_FREE_MODALITIES.has(row.modality);
                  return (
                    <tr
                      key={row.modality}
                      onClick={() => {
                        if (!isLockedRow) setModality(row.modality);
                      }}
                      className={`transition-colors duration-75 ${
                        isLockedRow
                          ? "blur-[4px] select-none pointer-events-none opacity-60"
                          : isSelected
                            ? "bg-violet-50/75 cursor-pointer"
                            : "hover:bg-stone-50 cursor-pointer"
                      }`}
                    >
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <MarketplaceBadge
                            marketplace={row.marketplace}
                            compact
                          />
                          <span className="font-semibold text-stone-800">
                            {MARKETPLACE_FEE_RULES[row.modality].shortLabel}
                          </span>
                          {isBest && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              <Trophy className="h-3 w-3" />
                              Mais Lucrativo
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-stone-700">
                        {formatBRL(row.commissionValue)} (
                        {row.commissionRatePct}%)
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-stone-700">
                        {formatBRL(row.fixedFeeValue)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-stone-700">
                        {formatBRL(row.shippingCost)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-bold tabular-nums ${
                          row.netProfit > 0
                            ? "text-emerald-700"
                            : "text-rose-700"
                        }`}
                      >
                        {formatBRL(row.netProfit)}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold tabular-nums text-stone-800">
                        {formatPct(row.netMarginPct)}
                      </td>
                      <td className="py-3 pl-3 text-right tabular-nums text-stone-600">
                        {formatBRL(row.breakevenPrice)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </RubberBandContainer>

          {!authenticated && (
            <div className="mt-3 rounded-2xl border border-violet-200 bg-violet-50/95 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-violet-950">
                  Crie sua conta grátis para comparar todos os 7 marketplaces
                </div>
                <p className="text-[11px] text-violet-800/80">
                  Libere ML Premium, Shopee Frete Grátis, Amazon FBA/FBM, TikTok
                  Shop, AliExpress, Shein e Temu lado a lado.
                </p>
              </div>
              <Link
                href="/login"
                className="pc-pressable inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold shrink-0"
              >
                <Lock className="h-3.5 w-3.5" />
                Criar conta grátis
              </Link>
            </div>
          )}
          </div>
        </section>
      </div>
    </SkeletonHandoff>
  );
}

export default function CalculadoraPage() {
  return (
    <Suspense fallback={<CalculatorSkeleton />}>
      <CalculadoraContent />
    </Suspense>
  );
}
