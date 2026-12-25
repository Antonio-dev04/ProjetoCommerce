"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bookmark,
  Calculator,
  Compass,
  Factory,
  Flame,
  TrendingUp,
} from "lucide-react";
import { getCategoryById } from "@/data/seed";
import type {
  ListingModality,
  RadarProduct,
  Supplier,
} from "@/types/commerce";
import {
  compareAllChannels,
  formatBRL,
  formatPct,
  MARKETPLACE_FEE_RULES,
  type FeeRuleVersion,
} from "@/lib/margin-engine";
import { matchSuppliersForProduct } from "@/lib/sourcing";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  MarketplaceBadge,
  ScorePill,
  TrendBadge,
} from "@/components/MarketplaceBadge";
import {
  LiquidHeartButton,
  MagneticButton,
  MaskReveal,
  SkeletonBlock,
  SkeletonHandoff,
} from "@/components/ui";

export default function DashboardPage() {
  const router = useRouter();
  const {
    hydrated,
    authenticated,
    watchlist,
    simulations,
    isWatched,
    toggleWatchlist,
    defaultTaxRegime,
    defaultTaxRatePct,
  } = useWorkspace();

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<RadarProduct[]>([]);
  const [feeRules, setFeeRules] = useState<
    Record<ListingModality, FeeRuleVersion>
  >(MARKETPLACE_FEE_RULES);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/suppliers", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetch("/api/products?limit=100", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetch("/api/fee-rules", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ]).then(([supData, prodData, feeData]) => {
      if (!active) return;
      if (supData?.items) {
        setSuppliers(supData.items as Supplier[]);
      }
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

  const enrichedTopProducts = useMemo(() => {
    return [...products]
      .sort((a, b) => b.opportunityScore - a.opportunityScore)
      .slice(0, 4)
      .map((product) => {
        const comparisons = compareAllChannels(
          {
            categoryId: product.categoryId,
            salePrice: product.avgSalePrice,
            unitCost: product.estimatedWholesaleCost,
            packagingCost: 2.5,
            taxRegime: defaultTaxRegime,
            taxRatePct: defaultTaxRatePct,
            adsAcosPct: 4,
          },
          feeRules,
        );
        const bestChannel = [...comparisons].sort(
          (a, b) => b.netProfit - a.netProfit,
        )[0];
        const matchedSuppliers = matchSuppliersForProduct(
          product,
          suppliers,
        );
        return { product, bestChannel, supplierCount: matchedSuppliers.length };
      });
  }, [products, feeRules, defaultTaxRegime, defaultTaxRatePct, suppliers]);

  const avgBestMargin = useMemo(() => {
    const priced = products.filter((p) => p.avgSalePrice > 0);
    if (priced.length === 0) return 0;
    const margins = priced.map((product) => {
      const best = compareAllChannels(
        {
          categoryId: product.categoryId,
          salePrice: product.avgSalePrice,
          unitCost: product.estimatedWholesaleCost,
          packagingCost: 2.5,
          taxRegime: defaultTaxRegime,
          taxRatePct: defaultTaxRatePct,
          adsAcosPct: 4,
        },
        feeRules,
      ).sort((a, b) => b.netMarginPct - a.netMarginPct)[0];
      return best?.netMarginPct ?? 0;
    });
    return margins.reduce((a, b) => a + b, 0) / margins.length;
  }, [products, feeRules, defaultTaxRegime, defaultTaxRatePct]);

  return (
    <div className="space-y-8">
      {/* Compact Hero with Mask Reveal + Display Accent + Yellow/Purple Magnetic CTAs */}
      <MaskReveal direction="up">
        <section className="rounded-3xl bg-gradient-to-br from-[#1e1136] via-[#34165f] to-[#1e1136] text-white p-6 sm:p-8 shadow-sm border border-violet-900/40">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-yellow-300 text-xs font-semibold mb-3">
                <Flame className="h-3.5 w-3.5 text-yellow-400" />
                Radar Brasil • 7 Canais
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight">
                Encontre o próximo{" "}
                <span className="font-display text-yellow-300 font-normal tracking-wider">
                  HIT
                </span>{" "}
                e valide sua margem.
              </h1>
              <p className="text-violet-200/85 text-sm mt-2.5">
                Tendências, fornecedores verificados e lucro líquido real em um
                só lugar.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <MagneticButton
                href="/radar"
                className="px-5 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#1e1136] text-sm font-bold shadow-sm"
              >
                <Compass className="h-4 w-4" />
                Explorar Radar
              </MagneticButton>
              <MagneticButton
                href="/calculadora"
                className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold border border-white/15"
              >
                <Calculator className="h-4 w-4" />
                Calcular Margem
              </MagneticButton>
            </div>
          </div>

          {/* Lean 3-Step Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/10">
            <Link
              href="/radar"
              className="pc-pressable flex items-center gap-3 rounded-xl bg-white/5 hover:bg-white/10 px-3.5 py-3 transition-colors"
            >
              <span className="h-7 w-7 rounded-lg bg-yellow-400/20 text-yellow-300 flex items-center justify-center text-xs font-bold shrink-0">
                1
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">Radar</div>
                <p className="text-xs text-violet-200/75 truncate">
                  Produtos em aceleração por canal
                </p>
              </div>
            </Link>
            <Link
              href="/fornecedores"
              className="pc-pressable flex items-center gap-3 rounded-xl bg-white/5 hover:bg-white/10 px-3.5 py-3 transition-colors"
            >
              <span className="h-7 w-7 rounded-lg bg-violet-400/25 text-violet-200 flex items-center justify-center text-xs font-bold shrink-0">
                2
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">
                  Fornecedores
                </div>
                <p className="text-xs text-violet-200/75 truncate">
                  CNPJ verificado e cotação rápida
                </p>
              </div>
            </Link>
            <Link
              href="/calculadora"
              className="pc-pressable flex items-center gap-3 rounded-xl bg-white/5 hover:bg-white/10 px-3.5 py-3 transition-colors"
            >
              <span className="h-7 w-7 rounded-lg bg-emerald-400/20 text-emerald-300 flex items-center justify-center text-xs font-bold shrink-0">
                3
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">Margem</div>
                <p className="text-xs text-violet-200/75 truncate">
                  Simulação multicanal instantânea
                </p>
              </div>
            </Link>
          </div>
        </section>
      </MaskReveal>

      {/* Lean KPI Cards with Skeleton Handoff */}
      <SkeletonHandoff
        ready={hydrated}
        skeleton={
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3"
              >
                <SkeletonBlock className="h-3.5 w-24 rounded-md" />
                <SkeletonBlock className="h-7 w-16 rounded-lg" />
                <SkeletonBlock className="h-3 w-28 rounded-md" />
              </div>
            ))}
          </div>
        }
      >
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
              <span>Radar</span>
              <Compass className="h-4 w-4 text-violet-700" />
            </div>
            <div className="mt-2 text-2xl font-bold text-stone-900 tabular-nums">
              {products.length}
            </div>
            <p className="text-xs text-stone-500 mt-1">produtos ativos</p>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
              <span>Margem Média</span>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-stone-900 tabular-nums">
              {formatPct(avgBestMargin)}
            </div>
            <p className="text-xs text-stone-500 mt-1">
              {defaultTaxRegime.toUpperCase()}{" "}
              {defaultTaxRegime === "mei" ? "0%" : `${defaultTaxRatePct}%`}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
              <span>Fornecedores</span>
              <Factory className="h-4 w-4 text-yellow-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-stone-900 tabular-nums">
              {suppliers.length}
            </div>
            <p className="text-xs text-stone-500 mt-1">com CNPJ e NF-e</p>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
              <span>Salvos</span>
              <Bookmark className="h-4 w-4 text-violet-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-stone-900 tabular-nums">
              {watchlist.length + simulations.length}
            </div>
            <p className="text-xs text-stone-500 mt-1">
              {watchlist.length} radar • {simulations.length} sim.
            </p>
          </div>
        </section>
      </SkeletonHandoff>

      {/* Top Opportunities — Leaner, scannable cards */}
      <MaskReveal direction="up" delayMs={80}>
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-[28px] text-violet-950 leading-tight">
                TOP OPORTUNIDADES
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Maiores scores da semana por demanda e margem.
              </p>
            </div>
            <Link
              href="/radar"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:text-violet-900 shrink-0"
            >
              Ver todos
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {enrichedTopProducts.map(
              ({ product, bestChannel, supplierCount }) => {
                const watched = isWatched(product.id);
                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl border border-stone-200 p-5 hover:border-violet-300 hover:shadow-xs transition-all flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <MarketplaceBadge
                            marketplace={product.primaryMarketplace}
                            compact
                          />
                          <TrendBadge
                            status={product.trendStatus}
                            growthPct={product.growth30dPct}
                          />
                        </div>
                        <ScorePill score={product.opportunityScore} />
                      </div>

                      <div>
                        <Link
                          href={`/radar/${product.id}`}
                          className="font-semibold text-stone-900 hover:text-violet-700 transition-colors leading-snug block line-clamp-1"
                        >
                          {product.name}
                        </Link>
                        <p className="text-xs text-stone-500 mt-1">
                          {getCategoryById(product.categoryId).shortName} •{" "}
                          {supplierCount} fornec.
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-stone-100">
                        <div>
                          <div className="text-[11px] text-stone-500">
                            Venda
                          </div>
                          <div className="text-sm font-bold text-stone-900 tabular-nums">
                            {product.avgSalePrice > 0
                              ? formatBRL(product.avgSalePrice)
                              : "Ver no ML"}
                          </div>
                        </div>
                            Venda
                          </div>
                          <div className="text-sm font-bold text-stone-900 tabular-nums">
                            {formatBRL(product.avgSalePrice)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-stone-500">
                            Custo
                          </div>
                          <div className="text-sm font-semibold text-stone-700 tabular-nums">
                            {formatBRL(product.estimatedWholesaleCost)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-stone-500">
                            Lucro Est.
                          </div>
                          <div className="text-sm font-bold text-emerald-700 tabular-nums">
                            {formatBRL(bestChannel.netProfit)}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Link
                        href={`/radar/${product.id}`}
                        className="pc-pressable flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold"
                      >
                        Analisar
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={`/calculadora?produto=${product.id}`}
                        className="pc-pressable inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-semibold"
                      >
                        <Calculator className="h-3.5 w-3.5" />
                        Simular
                      </Link>
                      <LiquidHeartButton
                        active={watched}
                        onToggle={() => {
                          if (!authenticated) {
                            router.push("/login");
                            return;
                          }
                          toggleWatchlist(
                            product.id,
                            product.estimatedWholesaleCost,
                          );
                        }}
                        title={
                          watched
                            ? "Remover da Watchlist"
                            : "Favoritar na Watchlist"
                        }
                        className="min-h-[40px] px-3"
                      />
                    </div>
                  </div>
                );
              },
            )}
          </div>
        </section>
      </MaskReveal>
    </div>
  );
}
