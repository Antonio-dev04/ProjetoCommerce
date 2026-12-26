"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Factory,
  Globe,
  Lock,
  MessageCircle,
  ShieldCheck,
  Star,
} from "lucide-react";
import { getCategoryById } from "@/data/seed";
import type { RadarProduct } from "@/types/commerce";
import {
  compareAllChannels,
  formatBRL,
  formatPct,
} from "@/lib/margin-engine";
import {
  buildExternalSearchShortcuts,
  buildWhatsappQuoteMessage,
  buildWhatsappUrl,
  getSupplierAverageRating,
  type MatchedSupplier,
} from "@/lib/sourcing";
import { useWorkspace } from "@/context/WorkspaceContext";
import { trackEvent } from "@/lib/analytics";
import {
  CompetitionBadge,
  MarketplaceBadge,
  ScorePill,
  TrendBadge,
} from "@/components/MarketplaceBadge";
import { PriceHistoryChart } from "@/components/PriceHistoryChart";
import {
  ActionProgressButton,
  BlurCrossfadeIcon,
  LiquidHeartButton,
  MagneticButton,
  MaskedReveal,
  RubberBandRail,
} from "@/components/ui/craft";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const {
    authenticated,
    isWatched,
    toggleWatchlist,
    isSupplierUnlocked,
    unlockSupplier,
    customReviews,
    defaultTaxRegime,
    defaultTaxRatePct,
  } = useWorkspace();

  const [product, setProduct] = useState<RadarProduct | null>(null);
  const [rawMatchedSuppliers, setRawMatchedSuppliers] = useState<
    MatchedSupplier[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [eanCopied, setEanCopied] = useState(false);
  const [recentlyUnlockedId, setRecentlyUnlockedId] = useState<string | null>(
    null,
  );
  const [unlockFeedback, setUnlockFeedback] = useState<{
    supplierId: string;
    message: string;
    requiresAuth?: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/products/${encodeURIComponent(params.id)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            product?: RadarProduct;
            matchedSuppliers?: MatchedSupplier[];
          } | null,
        ) => {
          if (!active) return;
          setProduct(data?.product ?? null);
          setRawMatchedSuppliers(data?.matchedSuppliers ?? []);
          if (data?.product) {
            trackEvent("radar_product_viewed", {
              productId: data.product.id,
              categoryId: data.product.categoryId,
              opportunityScore: data.product.opportunityScore,
            });
          }
          setLoading(false);
        },
      )
      .catch(() => {
        if (!active) return;
        setProduct(null);
        setRawMatchedSuppliers([]);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.id, authenticated]);

  const matchedSuppliers = useMemo(() => {
    return rawMatchedSuppliers.map((m) => ({
      ...m,
      supplier: {
        ...m.supplier,
        reviews: [...(customReviews[m.supplier.id] ?? []), ...m.supplier.reviews],
      },
    }));
  }, [rawMatchedSuppliers, customReviews]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-sm text-stone-500">
        Carregando detalhes do produto...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-3">
        <h1 className="text-lg font-bold text-stone-900">
          Produto não encontrado
        </h1>
        <Link
          href="/radar"
          className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-violet-700 text-white text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para o Radar
        </Link>
      </div>
    );
  }
  const externalShortcuts = buildExternalSearchShortcuts(product.name);
  const comparisons = compareAllChannels({
    categoryId: product.categoryId,
    salePrice: product.avgSalePrice,
    unitCost: product.estimatedWholesaleCost,
    packagingCost: 2.5,
    taxRegime: defaultTaxRegime,
    taxRatePct: defaultTaxRatePct,
    adsAcosPct: 4,
  });
  const bestChannel = [...comparisons].sort(
    (a, b) => b.netProfit - a.netProfit,
  )[0];
  const watched = isWatched(product.id);

  const handleCopyEan = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(product.ean).catch(() => {});
    }
    setEanCopied(true);
    window.setTimeout(() => setEanCopied(false), 1800);
  };

  const handleUnlock = async (supplierId: string) => {
    setUnlockFeedback(null);
    const res = await unlockSupplier(supplierId);
    if (res.ok) {
      if (res.contact) {
        setRawMatchedSuppliers((prev) =>
          prev.map((m) =>
            m.supplier.id === supplierId
              ? {
                  ...m,
                  supplier: {
                    ...m.supplier,
                    whatsapp: res.contact!.whatsapp,
                    websiteUrl: res.contact!.websiteUrl,
                    instagramHandle: res.contact!.instagramHandle,
                    contactUnlocked: true,
                  },
                }
              : m,
          ),
        );
      }
      setRecentlyUnlockedId(supplierId);
      window.setTimeout(() => {
        setRecentlyUnlockedId((curr) => (curr === supplierId ? null : curr));
      }, 1500);
    } else {
      setUnlockFeedback({
        supplierId,
        message: res.error || "Não foi possível liberar o contato.",
        requiresAuth: res.requiresAuth,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/radar"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-violet-700 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para o Radar em Alta
        </Link>
        <span className="text-xs text-stone-500">
          Atualizado em {product.lastUpdatedAt}
        </span>
      </div>

      {/* Product Header Card — MaskedReveal + LiquidHeart + MagneticButton */}
      <MaskedReveal direction="up">
        <section className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="space-y-2.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <ScorePill score={product.opportunityScore} />
                <MarketplaceBadge marketplace={product.primaryMarketplace} />
                <TrendBadge
                  status={product.trendStatus}
                  growthPct={product.growth30dPct}
                />
                <CompetitionBadge level={product.competition} />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
                {product.name}
              </h1>
              <p className="text-sm text-stone-600 leading-relaxed">
                {product.summary}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                <span>{getCategoryById(product.categoryId).name}</span>
                <button
                  type="button"
                  onClick={handleCopyEan}
                  className="inline-flex items-center gap-1.5 tabular-nums hover:text-violet-700 transition-colors"
                  title="Copiar EAN"
                >
                  <span>EAN: {product.ean}</span>
                  <BlurCrossfadeIcon
                    active={eanCopied}
                    className="h-3.5 w-3.5"
                    idleIcon={<Copy className="h-3.5 w-3.5" />}
                    activeIcon={
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    }
                  />
                </button>
                <span className="tabular-nums">
                  Peso est.: {product.estimatedWeightGrams}g
                </span>
                <span className="tabular-nums">
                  Demanda total est.:{" "}
                  <strong className="text-stone-700">
                    {product.estimatedMonthlyDemand.toLocaleString("pt-BR")}/mês
                  </strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap gap-2 shrink-0">
              <LiquidHeartButton
                active={watched}
                showLabel
                label="Monitorar"
                activeLabel="Na Watchlist"
                onToggle={() => {
                  if (!authenticated) {
                    router.push("/login");
                    return;
                  }
                  toggleWatchlist(product.id, product.estimatedWholesaleCost);
                }}
                className="min-h-[42px]"
              />
              <MagneticButton
                href={`/calculadora?produto=${product.id}`}
                className="px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#1e1136] text-xs font-bold shadow-xs"
              >
                <Calculator className="h-4 w-4" />
                Abrir na Calculadora de Margem
              </MagneticButton>
            </div>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-stone-100">
            <div className="rounded-xl bg-stone-50 p-3.5">
              <div className="text-xs text-stone-500">Preço Médio de Venda</div>
              {product.avgSalePrice > 0 ? (
                <div className="text-lg font-bold text-stone-900 tabular-nums mt-0.5">
                  {formatBRL(product.avgSalePrice)}
                </div>
              ) : (
                <a
                  href={
                    product.offers[0]?.referenceUrl ||
                    `https://lista.mercadolivre.com.br/${encodeURIComponent(product.name)}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-bold text-violet-700 hover:text-violet-900 mt-1"
                >
                  Consultar no ML
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            <div className="rounded-xl bg-stone-50 p-3.5">
              <div className="text-xs text-stone-500">
                Custo Atacado Estimado
              </div>
              <div className="text-lg font-bold text-stone-900 tabular-nums mt-0.5">
                {product.avgSalePrice > 0
                  ? formatBRL(product.estimatedWholesaleCost)
                  : "Simular na calc."}
              </div>
            </div>
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-3.5">
              <div className="text-xs text-emerald-800">
                Melhor Canal ({bestChannel.modalityLabel.split("—")[0].trim()})
              </div>
              <div className="text-lg font-bold text-emerald-700 tabular-nums mt-0.5">
                {product.avgSalePrice > 0
                  ? `${formatBRL(bestChannel.netProfit)} (${formatPct(bestChannel.netMarginPct)})`
                  : "Tendência ML"}
              </div>
            </div>
            <div className="rounded-xl bg-violet-50/70 border border-violet-100 p-3.5">
              <div className="text-xs text-violet-800">
                Fornecedores Compatíveis
              </div>
              <div className="text-lg font-bold text-violet-700 tabular-nums mt-0.5">
                {matchedSuppliers.length} opções BR
              </div>
            </div>
          </div>
        </section>
      </MaskedReveal>

      {/* Price History & Marketplace Offers */}
      <MaskedReveal direction="up" delayMs={80}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5">
            <div className="mb-4">
              <h2 className="text-base font-bold text-stone-900">
                Histórico de Preço (Últimos 30 dias)
              </h2>
              <p className="text-xs text-stone-500">
                Comparação do preço médio praticado em cada marketplace.
              </p>
            </div>
            <PriceHistoryChart data={product.priceHistory} />
          </section>

          <section className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
            <div>
              <h2 className="text-base font-bold text-stone-900">
                Panorama por Marketplace
              </h2>
              <p className="text-xs text-stone-500">
                Faixa de preço, número de anunciantes e demanda mensal estimada.
              </p>
            </div>

            <div className="space-y-3">
              {product.offers.map((offer) => (
                <div
                  key={offer.marketplace}
                  className="rounded-xl border border-stone-200 p-3.5 space-y-2 hover:border-violet-200 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <MarketplaceBadge marketplace={offer.marketplace} />
                    <a
                      href={offer.referenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline"
                    >
                      Ver anúncios
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="text-stone-500 block">Mín – Máx</span>
                      <span className="font-semibold text-stone-800 tabular-nums">
                        {formatBRL(offer.minPrice)} –{" "}
                        {formatBRL(offer.maxPrice)}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-500 block">Médio</span>
                      <span className="font-bold text-stone-900 tabular-nums">
                        {formatBRL(offer.avgPrice)}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-500 block">Concorrentes</span>
                      <span className="font-semibold text-stone-800 tabular-nums">
                        {offer.activeSellers} sellers
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </MaskedReveal>

      {/* Matched Suppliers */}
      <section className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
              <Factory className="h-5 w-5 text-violet-700" />
              Onde Comprar — Fornecedores Compatíveis (BR)
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Pareamento automático por catálogo curado, afinidade de tags e
              categoria.
            </p>
          </div>
          <Link
            href="/fornecedores"
            className="text-xs font-semibold text-violet-700 hover:underline"
          >
            Explorar diretório completo →
          </Link>
        </div>

        <div className="space-y-4">
          {matchedSuppliers.map((match) => {
            const { supplier } = match;
            const unlocked =
              Boolean(supplier.contactUnlocked) ||
              isSupplierUnlocked(supplier.id);
            const justUnlocked = recentlyUnlockedId === supplier.id;
            const avgRating = getSupplierAverageRating(supplier);
            const quoteMsg = buildWhatsappQuoteMessage(
              supplier.name,
              product.name,
              match.minUnits ?? supplier.moqUnits,
            );
            const waUrl = buildWhatsappUrl(supplier.whatsapp, quoteMsg);
            const simCost =
              match.estimatedWholesaleMin ?? product.estimatedWholesaleCost;

            return (
              <div
                key={supplier.id}
                className="rounded-xl border border-stone-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-violet-200 transition-colors"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                        match.matchType === "curado"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : match.matchType === "semantico"
                            ? "bg-violet-50 text-violet-700 border-violet-200"
                            : "bg-stone-100 text-stone-700 border-stone-200"
                      }`}
                    >
                      {match.matchLabel}
                    </span>
                    {supplier.cnpjVerified && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        CNPJ Verificado
                      </span>
                    )}
                    {supplier.issuesNFe && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-600">
                        <CheckCircle2 className="h-3.5 w-3.5 text-violet-700" />
                        Emite NF-e
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="font-semibold text-stone-900">
                      {supplier.name}
                    </h3>
                    <span className="text-xs text-stone-500">
                      {supplier.hub} • {supplier.city}/{supplier.state}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {avgRating} ({supplier.reviews.length})
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-stone-600">
                    {match.estimatedWholesaleMin &&
                      match.estimatedWholesaleMax && (
                        <span className="tabular-nums">
                          Faixa atacado:{" "}
                          <strong className="text-stone-900">
                            {formatBRL(match.estimatedWholesaleMin)} –{" "}
                            {formatBRL(match.estimatedWholesaleMax)}
                          </strong>
                        </span>
                      )}
                    <span className="tabular-nums">
                      Pedido mín.:{" "}
                      <strong className="text-stone-800">
                        {formatBRL(supplier.moqBRL)} ({supplier.moqUnits} un.)
                      </strong>
                    </span>
                    <span>
                      Despacho médio:{" "}
                      <strong className="text-stone-800">
                        {supplier.avgDispatchDays} dia
                        {supplier.avgDispatchDays > 1 ? "s" : ""} útil
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                  <Link
                    href={`/calculadora?produto=${product.id}&custo=${simCost}`}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700 transition-colors"
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    Simular com {formatBRL(simCost)}
                  </Link>

                  {!authenticated ? (
                    <Link
                      href="/login"
                      className="pc-pressable inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Entrar para ver fornecedor
                    </Link>
                  ) : unlocked ? (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors ${
                        justUnlocked ? "craft-confirm-pulse" : ""
                      }`}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Cotar no WhatsApp
                    </a>
                  ) : (
                    <ActionProgressButton
                      idleLabel="Liberar Contato (1 crédito)"
                      progressLabel="Liberando contato"
                      icon={<Lock className="h-3.5 w-3.5" />}
                      onComplete={() => handleUnlock(supplier.id)}
                    />
                  )}
                </div>
                {unlockFeedback?.supplierId === supplier.id && (
                  <div className="w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 flex items-center justify-between gap-2">
                    <span>{unlockFeedback.message}</span>
                    {unlockFeedback.requiresAuth ? (
                      <Link
                        href="/login"
                        className="font-semibold text-violet-700 hover:underline shrink-0"
                      >
                        Fazer login →
                      </Link>
                    ) : (
                      <Link
                        href="/planos"
                        className="font-semibold text-violet-700 hover:underline shrink-0"
                      >
                        Ver planos →
                      </Link>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* External Search Shortcuts — RubberBandRail for elastic edge feel */}
      <section className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
            <Globe className="h-4 w-4 text-violet-700" />
            Atalhos Inteligentes de Busca Externa
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Compare preços em atacadistas nacionais ou valide custo de fábrica
            na China em 1 clique.
          </p>
        </div>

        <RubberBandRail>
          <div className="grid grid-flow-col auto-cols-[minmax(200px,1fr)] lg:grid-flow-row lg:grid-cols-5 gap-3">
            {externalShortcuts.map((shortcut) => (
              <a
                key={shortcut.id}
                href={shortcut.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-stone-200 hover:border-violet-300 hover:bg-violet-50/40 p-3.5 transition-colors flex flex-col justify-between gap-2"
              >
                <div>
                  <span
                    className={`inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      shortcut.region === "Brasil"
                        ? "bg-yellow-100 text-stone-900"
                        : "bg-violet-100 text-violet-800"
                    }`}
                  >
                    {shortcut.region}
                  </span>
                  <div className="text-sm font-semibold text-stone-900 mt-2 flex items-center justify-between gap-1">
                    <span>{shortcut.label}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                  </div>
                </div>
                <p className="text-[11px] text-stone-500">{shortcut.hint}</p>
              </a>
            ))}
          </div>
        </RubberBandRail>
      </section>
    </div>
  );
}
