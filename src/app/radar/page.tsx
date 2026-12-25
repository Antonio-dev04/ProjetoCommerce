"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Calculator,
  Check,
  ChevronDown,
  Copy,
  Factory,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import {
  CATEGORIES,
  getCategoryById,
} from "@/data/seed";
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
  CompetitionBadge,
  MarketplaceBadge,
  ScorePill,
  TrendBadge,
} from "@/components/MarketplaceBadge";
import {
  BlurIconSwap,
  ExpandablePanel,
  ExpandableSearch,
  GlideTabs,
  LiquidHeartButton,
  OriginAwareMenu,
  RubberBandContainer,
  SkeletonBlock,
  SkeletonHandoff,
} from "@/components/ui";
import type {
  CategoryId,
  ListingModality,
  MarketplaceId,
  RadarProduct,
  Supplier,
  TrendStatus,
} from "@/types/commerce";

type PriceRange = "all" | "under_79" | "79_150" | "over_150";
type SortBy = "score" | "growth" | "margin" | "demand";

const MARKETPLACE_TABS: { value: MarketplaceId | "all"; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "mercadolivre", label: "Mercado Livre" },
  { value: "shopee", label: "Shopee" },
  { value: "amazon", label: "Amazon" },
  { value: "tiktokshop", label: "TikTok Shop" },
  { value: "aliexpress", label: "AliExpress" },
  { value: "shein", label: "Shein" },
  { value: "temu", label: "Temu" },
];

export default function RadarPage() {
  const router = useRouter();
  const {
    hydrated,
    authenticated,
    isWatched,
    toggleWatchlist,
    defaultTaxRegime,
    defaultTaxRatePct,
  } = useWorkspace();

  const [query, setQuery] = useState("");
  const [marketplace, setMarketplace] = useState<MarketplaceId | "all">("all");
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [trend, setTrend] = useState<TrendStatus | "all">("all");
  const [priceRange, setPriceRange] = useState<PriceRange>("all");
  const [sortBy, setSortBy] = useState<SortBy>("score");
  const [copiedEan, setCopiedEan] = useState<string | null>(null);
  const [expandedProductId, setExpandedProductId] = useState<string | null>(
    null,
  );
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

  const activeFilterCount =
    (query.trim() ? 1 : 0) +
    (marketplace !== "all" ? 1 : 0) +
    (category !== "all" ? 1 : 0) +
    (trend !== "all" ? 1 : 0) +
    (priceRange !== "all" ? 1 : 0);

  const clearFilters = () => {
    setQuery("");
    setMarketplace("all");
    setCategory("all");
    setTrend("all");
    setPriceRange("all");
  };

  const handleCopyEan = (ean: string) => {
    navigator.clipboard?.writeText(ean).catch(() => {});
    setCopiedEan(ean);
    window.setTimeout(() => {
      setCopiedEan((prev) => (prev === ean ? null : prev));
    }, 1800);
  };

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();

    return products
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
      return { product, bestChannel, matchedSuppliers };
    })
      .filter(({ product }) => {
        if (q) {
          const inName = product.name.toLowerCase().includes(q);
          const inEan = product.ean.includes(q);
          const inTags = product.tags.some((t) => t.toLowerCase().includes(q));
          if (!inName && !inEan && !inTags) return false;
        }
        if (
          marketplace !== "all" &&
          product.primaryMarketplace !== marketplace &&
          !product.offers.some((o) => o.marketplace === marketplace)
        ) {
          return false;
        }
        if (category !== "all" && product.categoryId !== category) {
          return false;
        }
        if (trend !== "all" && product.trendStatus !== trend) {
          return false;
        }
        if (priceRange === "under_79" && product.avgSalePrice >= 79) {
          return false;
        }
        if (
          priceRange === "79_150" &&
          (product.avgSalePrice < 79 || product.avgSalePrice > 150)
        ) {
          return false;
        }
        if (priceRange === "over_150" && product.avgSalePrice <= 150) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "growth") {
          return b.product.growth30dPct - a.product.growth30dPct;
        }
        if (sortBy === "margin") {
          return b.bestChannel.netMarginPct - a.bestChannel.netMarginPct;
        }
        if (sortBy === "demand") {
          return (
            b.product.estimatedMonthlyDemand - a.product.estimatedMonthlyDemand
          );
        }
        return b.product.opportunityScore - a.product.opportunityScore;
      });
  }, [
    products,
    feeRules,
    query,
    marketplace,
    category,
    trend,
    priceRange,
    sortBy,
    suppliers,
    defaultTaxRegime,
    defaultTaxRatePct,
  ]);

  return (
    <div className="space-y-6">
      {/* Lean Header with Display Font */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-violet-950 tracking-wide">
            RADAR
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Produtos em alta cruzados com fornecedores e margem líquida.
          </p>
        </div>
        <div className="text-xs text-stone-500 bg-white border border-stone-200 rounded-xl px-3.5 py-2 shrink-0 tabular-nums">
          <strong className="text-stone-800">{items.length}</strong> de{" "}
          {products.length} produtos
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <RubberBandContainer className="pb-0.5 max-w-full">
            <GlideTabs
              options={MARKETPLACE_TABS}
              value={marketplace}
              onChange={setMarketplace}
              ariaLabel="Filtrar por marketplace líder"
              size="sm"
            />
          </RubberBandContainer>

          <div className="flex items-center gap-2 lg:flex-1 lg:justify-end">
            <div className="flex-1 lg:flex-none lg:min-w-[200px] lg:max-w-sm flex justify-end">
              <ExpandableSearch
                value={query}
                onChange={setQuery}
                placeholder="Buscar produto ou EAN..."
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <SlidersHorizontal className="h-4 w-4 text-stone-400 hidden sm:block" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortBy)}
                className="px-3 py-2.5 text-xs font-semibold rounded-xl border border-stone-200 bg-white text-stone-700 focus:outline-none focus:border-violet-500"
                aria-label="Ordenar por"
              >
                <option value="score">Score</option>
                <option value="growth">Crescimento</option>
                <option value="margin">Margem</option>
                <option value="demand">Demanda</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryId | "all")}
            className="px-3 py-2 text-xs font-medium rounded-xl border border-stone-200 bg-stone-50 text-stone-700"
          >
            <option value="all">Categoria: Todas</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={trend}
            onChange={(e) => setTrend(e.target.value as TrendStatus | "all")}
            className="px-3 py-2 text-xs font-medium rounded-xl border border-stone-200 bg-stone-50 text-stone-700"
          >
            <option value="all">Tendência: Todas</option>
            <option value="explosao">Explosão (+60%)</option>
            <option value="em_alta">Em Alta</option>
            <option value="estavel">Estável</option>
          </select>

          <select
            value={priceRange}
            onChange={(e) => setPriceRange(e.target.value as PriceRange)}
            className="px-3 py-2 text-xs font-medium rounded-xl border border-stone-200 bg-stone-50 text-stone-700"
          >
            <option value="all">Preço: Qualquer</option>
            <option value="under_79">Até R$ 79</option>
            <option value="79_150">R$ 79 – R$ 150</option>
            <option value="over_150">Acima de R$ 150</option>
          </select>
        </div>

        <ExpandablePanel open={activeFilterCount > 0}>
          <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between gap-3">
            <span className="text-xs text-stone-500 tabular-nums">
              <strong className="text-stone-700">{activeFilterCount}</strong>{" "}
              {activeFilterCount === 1 ? "filtro ativo" : "filtros ativos"}
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="pc-pressable inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-violet-50 hover:border-violet-200 hover:text-violet-800 text-stone-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpar filtros
            </button>
          </div>
        </ExpandablePanel>
      </div>

      {/* Lean Product Cards — SkeletonHandoff + details tucked in ExpandablePanel */}
      <SkeletonHandoff
        ready={hydrated}
        skeleton={
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-2.5 flex-1">
                  <div className="flex gap-2">
                    <SkeletonBlock className="h-6 w-12 rounded-lg" />
                    <SkeletonBlock className="h-6 w-20 rounded-full" />
                    <SkeletonBlock className="h-6 w-20 rounded-md" />
                  </div>
                  <SkeletonBlock className="h-5 w-72 max-w-full rounded-md" />
                  <SkeletonBlock className="h-3.5 w-48 rounded-md" />
                </div>
                <SkeletonBlock className="h-16 lg:w-64 rounded-xl" />
                <SkeletonBlock className="h-10 lg:w-52 rounded-xl" />
              </div>
            ))}
          </div>
        }
      >
        {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-3">
          <p className="text-sm font-medium text-stone-700">
            Nenhum produto encontrado com esses filtros.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="pc-pressable inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(({ product, bestChannel, matchedSuppliers }) => {
            const watched = isWatched(product.id);
            const isCopied = copiedEan === product.ean;
            const isExpanded = expandedProductId === product.id;

            return (
              <article
                key={product.id}
                className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 hover:border-violet-300 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Clean identity */}
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ScorePill score={product.opportunityScore} />
                      <MarketplaceBadge
                        marketplace={product.primaryMarketplace}
                        compact
                      />
                      <TrendBadge
                        status={product.trendStatus}
                        growthPct={product.growth30dPct}
                      />
                    </div>

                    <div>
                      <Link
                        href={`/radar/${product.id}`}
                        className="text-base font-semibold text-stone-900 hover:text-violet-700 transition-colors block truncate"
                      >
                        {product.name}
                      </Link>
                      <div className="text-xs text-stone-500 mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 tabular-nums">
                        <span>
                          {getCategoryById(product.categoryId).shortName}
                        </span>
                        <span>•</span>
                        <span>
                          {product.estimatedMonthlyDemand.toLocaleString(
                            "pt-BR",
                          )}{" "}
                          vendas/mês
                        </span>
                        <span>•</span>
                        <span>{matchedSuppliers.length} fornec.</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedProductId(isExpanded ? null : product.id)
                      }
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-900 cursor-pointer"
                    >
                      <span>{isExpanded ? "Menos detalhes" : "Ver detalhes"}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>

                  {/* Middle: Compact Metrics */}
                  {product.avgSalePrice > 0 ? (
                    <div className="grid grid-cols-3 gap-3 lg:w-64 shrink-0 bg-stone-50 rounded-xl p-3 border border-stone-100">
                      <div>
                        <div className="text-[11px] text-stone-500">Venda</div>
                        <div className="text-sm font-bold text-stone-900 tabular-nums">
                          {formatBRL(product.avgSalePrice)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-stone-500">Lucro</div>
                        <div className="text-sm font-bold text-emerald-700 tabular-nums">
                          {formatBRL(bestChannel.netProfit)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-stone-500">Margem</div>
                        <div className="text-sm font-bold text-emerald-700 tabular-nums">
                          {formatPct(bestChannel.netMarginPct)}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 lg:w-64 shrink-0 bg-amber-50/60 rounded-xl p-3 border border-amber-100">
                      <div>
                        <div className="text-[11px] text-stone-500">Preço no ML</div>
                        <a
                          href={
                            product.offers[0]?.referenceUrl ||
                            `https://lista.mercadolivre.com.br/${encodeURIComponent(product.name)}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:text-violet-900"
                        >
                          Ver no ML
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                      <div>
                        <div className="text-[11px] text-stone-500">Catálogo</div>
                        <div className="text-xs font-bold text-stone-800 tabular-nums">
                          {(product.offers[0]?.activeSellers ?? 0) > 0
                            ? `${product.offers[0]?.activeSellers}+ anúncios`
                            : "Em alta"}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Right: Actions */}
                  <div className="flex items-center gap-2 lg:w-52 shrink-0 justify-end">
                    <Link
                      href={`/radar/${product.id}`}
                      className="pc-pressable flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold"
                    >
                      <Factory className="h-3.5 w-3.5" />
                      Abrir
                      <ArrowUpRight className="h-3.5 w-3.5" />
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
                          : "Adicionar à Watchlist"
                      }
                    />
                    <OriginAwareMenu
                      align="right"
                      triggerLabel={`Ações para ${product.name}`}
                      items={[
                        {
                          id: "copy-ean",
                          label: isCopied ? "EAN copiado!" : "Copiar EAN",
                          icon: <Copy className="h-3.5 w-3.5" />,
                          onClick: () => handleCopyEan(product.ean),
                        },
                        {
                          id: "open-calc",
                          label: "Simular Margem",
                          icon: <Calculator className="h-3.5 w-3.5" />,
                          href: `/calculadora?produto=${product.id}`,
                        },
                        {
                          id: "open-detail",
                          label: "Ver análise",
                          icon: <ArrowUpRight className="h-3.5 w-3.5" />,
                          href: `/radar/${product.id}`,
                        },
                      ]}
                    />
                  </div>
                </div>

                {/* Progressive Disclosure Panel */}
                <ExpandablePanel open={isExpanded}>
                  <div className="mt-4 pt-4 border-t border-stone-100 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <CompetitionBadge level={product.competition} />
                        <button
                          type="button"
                          onClick={() => handleCopyEan(product.ean)}
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 tabular-nums border transition-colors cursor-pointer ${
                            isCopied
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 font-medium"
                              : "bg-stone-50 text-stone-600 border-stone-200 hover:text-stone-900"
                          }`}
                        >
                          <span>EAN: {product.ean}</span>
                          <BlurIconSwap
                            active={isCopied}
                            primaryIcon={<Copy className="h-3 w-3" />}
                            activeIcon={
                              <Check className="h-3 w-3 text-emerald-600" />
                            }
                            className="h-3 w-3"
                          />
                        </button>
                      </div>
                      <span className="text-stone-500 tabular-nums">
                        Atacado est.:{" "}
                        <strong className="text-stone-800">
                          {formatBRL(product.estimatedWholesaleCost)}
                        </strong>
                      </span>
                    </div>

                    <p className="text-xs text-stone-600 leading-relaxed">
                      {product.summary}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {matchedSuppliers.slice(0, 2).map((match) => (
                        <div
                          key={match.supplier.id}
                          className="rounded-xl bg-stone-50 border border-stone-200/70 p-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-stone-900 truncate">
                              {match.supplier.name}
                            </div>
                            <div className="text-[11px] text-stone-500 mt-0.5">
                              {match.supplier.hub} • MOQ{" "}
                              {formatBRL(match.supplier.moqBRL)}
                            </div>
                          </div>
                          <Link
                            href={`/radar/${product.id}`}
                            className="shrink-0 text-xs font-semibold text-violet-700 hover:text-violet-900"
                          >
                            Cotar →
                          </Link>
                        </div>
                      ))}
                    </div>
                  </div>
                </ExpandablePanel>
              </article>
            );
          })}
        </div>
      )}
      </SkeletonHandoff>
    </div>
  );
}
