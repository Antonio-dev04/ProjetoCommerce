"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquarePlus,
  RotateCcw,
  Send,
  ShieldCheck,
  Star,
  Truck,
} from "lucide-react";
import {
  CATEGORIES,
  SEED_SUPPLIERS,
  getCategoryById,
  getProductById,
} from "@/data/seed";
import { formatBRL } from "@/lib/margin-engine";
import {
  buildExternalSearchShortcuts,
  buildWhatsappQuoteMessage,
  buildWhatsappUrl,
  getSupplierAverageRating,
} from "@/lib/sourcing";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  BlurIconSwap,
  ConfirmPulseButton,
  ExpandablePanel,
  ExpandableSearch,
  OriginAwareMenu,
  ProgressMorphButton,
  RubberBandContainer,
  SkeletonBlock,
  SkeletonHandoff,
  SquashToggle,
} from "@/components/ui";
import type { CategoryId } from "@/types/commerce";

export default function FornecedoresPage() {
  const {
    hydrated,
    isSupplierUnlocked,
    unlockSupplier,
    unlockedSupplierIds,
    unlockQuota,
    customReviews,
    addSupplierReview,
  } = useWorkspace();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [maxMoq, setMaxMoq] = useState<number>(0);
  const [nfeOnly, setNfeOnly] = useState(false);
  const [copiedCnpj, setCopiedCnpj] = useState<string | null>(null);
  const [expandedSupplierId, setExpandedSupplierId] = useState<string | null>(
    null,
  );

  const activeFilterCount =
    (query.trim() ? 1 : 0) +
    (category !== "all" ? 1 : 0) +
    (stateFilter !== "all" ? 1 : 0) +
    (maxMoq > 0 ? 1 : 0) +
    (nfeOnly ? 1 : 0);

  const clearFilters = () => {
    setQuery("");
    setCategory("all");
    setStateFilter("all");
    setMaxMoq(0);
    setNfeOnly(false);
  };

  // External search helper
  const [externalQuery, setExternalQuery] = useState(
    "Mini Processador Elétrico USB",
  );

  // Review composer state
  const [reviewingSupplierId, setReviewingSupplierId] = useState<string | null>(
    null,
  );
  const [reviewAuthor, setReviewAuthor] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  const handleCopyCnpj = (cnpj: string) => {
    navigator.clipboard?.writeText(cnpj).catch(() => {});
    setCopiedCnpj(cnpj);
    window.setTimeout(() => {
      setCopiedCnpj((prev) => (prev === cnpj ? null : prev));
    }, 1800);
  };

  const states = useMemo(
    () => Array.from(new Set(SEED_SUPPLIERS.map((s) => s.state))).sort(),
    [],
  );

  const enrichedSuppliers = useMemo(() => {
    const q = query.trim().toLowerCase();

    return SEED_SUPPLIERS.map((s) => {
      const mergedReviews = [...(customReviews[s.id] ?? []), ...s.reviews];
      const merged = { ...s, reviews: mergedReviews };
      return {
        supplier: merged,
        avgRating: getSupplierAverageRating(merged),
      };
    })
      .filter(({ supplier }) => {
        if (q) {
          const hit =
            supplier.name.toLowerCase().includes(q) ||
            supplier.hub.toLowerCase().includes(q) ||
            supplier.city.toLowerCase().includes(q) ||
            supplier.description.toLowerCase().includes(q) ||
            supplier.tags.some((t) => t.toLowerCase().includes(q));
          if (!hit) return false;
        }
        if (category !== "all" && !supplier.categories.includes(category)) {
          return false;
        }
        if (stateFilter !== "all" && supplier.state !== stateFilter) {
          return false;
        }
        if (maxMoq > 0 && supplier.moqBRL > maxMoq) {
          return false;
        }
        if (nfeOnly && !supplier.issuesNFe) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.avgRating - a.avgRating);
  }, [query, category, stateFilter, maxMoq, nfeOnly, customReviews]);

  const externalShortcuts = useMemo(
    () =>
      externalQuery.trim()
        ? buildExternalSearchShortcuts(externalQuery.trim())
        : [],
    [externalQuery],
  );

  const handleSubmitReview = (supplierId: string): boolean => {
    if (!reviewComment.trim()) return false;
    addSupplierReview(supplierId, {
      authorName: reviewAuthor.trim() || "Lojista Verificado",
      authorPlan: "Starter",
      rating: reviewRating,
      qualityScore: reviewRating,
      deliveryScore: reviewRating,
      comment: reviewComment.trim(),
      verifiedPurchase: true,
    });
    setReviewAuthor("");
    setReviewRating(5);
    setReviewComment("");
    window.setTimeout(() => {
      setReviewingSupplierId((prev) => (prev === supplierId ? null : prev));
    }, 900);
    return true;
  };

  return (
    <div className="space-y-6">
      {/* Lean Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-violet-950 tracking-wide">
            FORNECEDORES
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Distribuidores verificados com CNPJ e cotação direta.
          </p>
        </div>
        <div className="text-xs bg-white border border-stone-200 rounded-xl px-3.5 py-2 text-stone-600 shrink-0 tabular-nums">
          Créditos:{" "}
          <strong className="text-violet-700">
            {unlockedSupplierIds.length}/{unlockQuota}
          </strong>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 max-w-xl">
            <ExpandableSearch
              value={query}
              onChange={setQuery}
              placeholder="Buscar fornecedor, polo ou nicho..."
            />
          </div>

          <SquashToggle
            id="nfe-only-toggle"
            checked={nfeOnly}
            onChange={setNfeOnly}
            label="Apenas com NF-e"
            className="px-1"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CategoryId | "all")}
            className="px-3 py-2 text-xs font-medium rounded-xl border border-stone-200 bg-stone-50 text-stone-700"
          >
            <option value="all">Nicho: Todos</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium rounded-xl border border-stone-200 bg-stone-50 text-stone-700"
          >
            <option value="all">UF: Todas</option>
            {states.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>

          <select
            value={maxMoq}
            onChange={(e) => setMaxMoq(Number(e.target.value))}
            className="px-3 py-2 text-xs font-medium rounded-xl border border-stone-200 bg-stone-50 text-stone-700"
          >
            <option value={0}>Pedido mín.: Qualquer</option>
            <option value={500}>Até R$ 500</option>
            <option value={800}>Até R$ 800</option>
            <option value={1000}>Até R$ 1.000</option>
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

      {/* Suppliers Grid — SkeletonHandoff + lean by default, details on demand via ExpandablePanel */}
      <SkeletonHandoff
        ready={hydrated}
        skeleton={
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2 flex-1">
                    <div className="flex gap-1.5">
                      <SkeletonBlock className="h-5 w-20 rounded-full" />
                      <SkeletonBlock className="h-5 w-14 rounded-full" />
                    </div>
                    <SkeletonBlock className="h-5 w-52 rounded-md" />
                    <SkeletonBlock className="h-3.5 w-40 rounded-md" />
                  </div>
                  <SkeletonBlock className="h-7 w-14 rounded-lg" />
                </div>
                <SkeletonBlock className="h-14 w-full rounded-xl" />
                <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                  <SkeletonBlock className="h-4 w-16 rounded-md" />
                  <SkeletonBlock className="h-10 w-36 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        }
      >
      {enrichedSuppliers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-3">
          <p className="text-sm font-medium text-stone-700">
            Nenhum fornecedor encontrado com esses filtros.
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {enrichedSuppliers.map(({ supplier, avgRating }) => {
          const unlocked = isSupplierUnlocked(supplier.id);
          const message = buildWhatsappQuoteMessage(supplier.name);
          const waUrl = buildWhatsappUrl(supplier.whatsapp, message);
          const isReviewOpen = reviewingSupplierId === supplier.id;
          const isDetailsOpen = expandedSupplierId === supplier.id;
          const isCnpjCopied = copiedCnpj === supplier.cnpj;

          const menuItems = [
            {
              id: "copy-cnpj",
              label: isCnpjCopied ? "CNPJ copiado!" : "Copiar CNPJ",
              icon: <Copy className="h-3.5 w-3.5" />,
              onClick: () => handleCopyCnpj(supplier.cnpj),
            },
            {
              id: "toggle-review",
              label: isReviewOpen ? "Fechar avaliação" : "Avaliar fornecedor",
              icon: <MessageSquarePlus className="h-3.5 w-3.5" />,
              onClick: () =>
                setReviewingSupplierId(isReviewOpen ? null : supplier.id),
            },
            ...(unlocked
              ? [
                  {
                    id: "open-catalog",
                    label: "Abrir catálogo",
                    icon: <ExternalLink className="h-3.5 w-3.5" />,
                    href: supplier.websiteUrl,
                    external: true,
                  },
                ]
              : []),
          ];

          return (
            <article
              key={supplier.id}
              className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col justify-between gap-4 hover:border-violet-300 transition-colors"
            >
              <div className="space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {supplier.cnpjVerified && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <ShieldCheck className="h-3 w-3" />
                          Verificado
                        </span>
                      )}
                      {supplier.issuesNFe && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-violet-50 text-violet-700 border border-violet-200">
                          <CheckCircle2 className="h-3 w-3" />
                          NF-e
                        </span>
                      )}
                    </div>
                    <h2 className="text-base font-bold text-stone-900 mt-2 truncate">
                      {supplier.name}
                    </h2>
                    <div className="flex items-center gap-1 text-xs text-stone-500 mt-0.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {supplier.hub} • {supplier.city}/{supplier.state}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-yellow-50 border border-yellow-200 text-stone-900 text-xs font-bold tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-500" />
                      {avgRating}
                    </div>
                    <div className="text-[11px] text-stone-500 mt-1 tabular-nums">
                      {supplier.reviews.length} aval.
                    </div>
                  </div>
                </div>

                {/* Compact Commercial Strip */}
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-stone-50 border border-stone-100 p-3 text-xs">
                  <div>
                    <span className="text-stone-500 block">MOQ</span>
                    <strong className="text-stone-900 tabular-nums">
                      {formatBRL(supplier.moqBRL)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">Mín.</span>
                    <strong className="text-stone-900 tabular-nums">
                      {supplier.moqUnits} un.
                    </strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">Despacho</span>
                    <strong className="text-stone-900 inline-flex items-center gap-1">
                      <Truck className="h-3 w-3 text-violet-700" />
                      {supplier.avgDispatchDays}d
                    </strong>
                  </div>
                </div>

                {/* Niches (capped at 3) */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {supplier.categories.slice(0, 3).map((catId) => (
                    <span
                      key={catId}
                      className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-[11px] font-medium"
                    >
                      {getCategoryById(catId).shortName}
                    </span>
                  ))}
                  {supplier.categories.length > 3 && (
                    <span className="text-[11px] text-stone-400 font-medium">
                      +{supplier.categories.length - 3}
                    </span>
                  )}
                </div>

                {/* Collapsible Details (CNPJ, description, linked products, latest review) */}
                <ExpandablePanel open={isDetailsOpen}>
                  <div className="space-y-3 pt-2 border-t border-stone-100 text-xs">
                    <p className="text-stone-600 leading-relaxed">
                      {supplier.description}
                    </p>

                    <button
                      type="button"
                      onClick={() => handleCopyCnpj(supplier.cnpj)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 border tabular-nums transition-colors cursor-pointer ${
                        isCnpjCopied
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 font-medium"
                          : "bg-stone-50 text-stone-600 border-stone-200 hover:text-stone-900"
                      }`}
                    >
                      <span>CNPJ: {supplier.cnpj}</span>
                      <BlurIconSwap
                        active={isCnpjCopied}
                        primaryIcon={<Copy className="h-3 w-3" />}
                        activeIcon={
                          <Check className="h-3 w-3 text-emerald-600" />
                        }
                        className="h-3 w-3"
                      />
                    </button>

                    {supplier.productLinks.length > 0 && (
                      <div className="space-y-1">
                        {supplier.productLinks.map((link) => {
                          const prod = getProductById(link.productId);
                          if (!prod) return null;
                          return (
                            <div
                              key={link.productId}
                              className="flex items-center justify-between gap-2 bg-stone-50 rounded-lg px-2.5 py-1.5"
                            >
                              <Link
                                href={`/radar/${prod.id}`}
                                className="text-stone-700 hover:text-violet-700 font-medium truncate"
                              >
                                {prod.name}
                              </Link>
                              <span className="text-emerald-700 font-semibold tabular-nums shrink-0">
                                {formatBRL(link.minWholesalePrice)} –{" "}
                                {formatBRL(link.maxWholesalePrice)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {supplier.reviews.length > 0 && (
                      <div className="rounded-xl bg-stone-50/80 border border-stone-100 p-3 space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-stone-500">
                          <span className="font-semibold text-stone-700">
                            {supplier.reviews[0].authorName}
                          </span>
                          <span>{supplier.reviews[0].createdAt}</span>
                        </div>
                        <p className="text-stone-600 italic">
                          &ldquo;{supplier.reviews[0].comment}&rdquo;
                        </p>
                      </div>
                    )}
                  </div>
                </ExpandablePanel>

                {/* Inline Add Review Form */}
                <ExpandablePanel open={isReviewOpen}>
                  <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-3.5 space-y-2.5 mt-1">
                    <div className="text-xs font-semibold text-stone-800">
                      Avaliar {supplier.name}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={reviewAuthor}
                        onChange={(e) => setReviewAuthor(e.target.value)}
                        placeholder="Seu nome"
                        className="px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 bg-white"
                      />
                      <select
                        value={reviewRating}
                        onChange={(e) =>
                          setReviewRating(Number(e.target.value))
                        }
                        className="px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 bg-white"
                      >
                        <option value={5}>5 estrelas</option>
                        <option value={4}>4 estrelas</option>
                        <option value={3}>3 estrelas</option>
                        <option value={2}>2 estrelas</option>
                        <option value={1}>1 estrela</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Prazo, qualidade e NF-e..."
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 bg-white"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setReviewingSupplierId(null)}
                        className="px-3 py-2 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <ConfirmPulseButton
                        idleLabel="Publicar"
                        confirmedLabel="Publicada!"
                        idleIcon={<Send className="h-3.5 w-3.5" />}
                        disabled={!reviewComment.trim()}
                        onConfirm={() => handleSubmitReview(supplier.id)}
                        className="bg-violet-700 hover:bg-violet-600 text-white"
                      />
                    </div>
                  </div>
                </ExpandablePanel>
              </div>

              {/* Action Bar */}
              <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedSupplierId(isDetailsOpen ? null : supplier.id)
                  }
                  aria-expanded={isDetailsOpen}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-900 cursor-pointer py-1"
                >
                  <span>{isDetailsOpen ? "Recolher" : "Detalhes"}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      isDetailsOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <div className="flex items-center gap-2">
                  {unlocked ? (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="pc-pressable inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  ) : (
                    <ProgressMorphButton
                      idleLabel="Liberar Contato"
                      idleIcon={<Lock className="h-3.5 w-3.5" />}
                      progressLabel="Liberando..."
                      onComplete={() => unlockSupplier(supplier.id)}
                    />
                  )}

                  <OriginAwareMenu
                    align="right"
                    triggerLabel={`Mais ações para ${supplier.name}`}
                    items={menuItems}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
      )}
      </SkeletonHandoff>

      {/* External Smart Search Generator */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-base sm:text-lg text-violet-950 tracking-wide flex items-center gap-2">
            <Globe className="h-4 w-4 text-violet-700" />
            BUSCA EXTERNA
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Gere atalhos diretos para cotar no Brasil ou na China.
          </p>
        </div>

        <input
          type="text"
          value={externalQuery}
          onChange={(e) => setExternalQuery(e.target.value)}
          placeholder="Ex.: Umidificador de Ar Ultrassônico..."
          className="w-full max-w-lg px-4 py-2.5 text-sm rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-violet-500/15 focus:border-violet-500"
        />

        <RubberBandContainer>
          <div className="grid grid-flow-col auto-cols-[minmax(190px,1fr)] lg:grid-flow-row lg:grid-cols-5 gap-3 pb-1">
            {externalShortcuts.map((shortcut) => (
              <a
                key={shortcut.id}
                href={shortcut.url}
                target="_blank"
                rel="noreferrer"
                className="pc-pressable rounded-xl border border-stone-200 hover:border-violet-300 hover:bg-violet-50/40 p-3.5 transition-colors flex flex-col justify-between gap-2"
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
                <p className="text-[11px] text-stone-500 line-clamp-1">
                  {shortcut.hint}
                </p>
              </a>
            ))}
          </div>
        </RubberBandContainer>
      </section>
    </div>
  );
}
