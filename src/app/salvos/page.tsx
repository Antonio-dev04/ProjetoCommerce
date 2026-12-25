"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bell,
  Bookmark,
  Calculator,
  ChevronDown,
  Compass,
  Trash2,
} from "lucide-react";
import { getProductById } from "@/data/seed";
import {
  MARKETPLACE_FEE_RULES,
  formatBRL,
  formatPct,
} from "@/lib/margin-engine";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  MarginHealthBadge,
  MarketplaceBadge,
  ScorePill,
} from "@/components/MarketplaceBadge";
import {
  ExpandablePanel,
  GlideTabs,
  HoldToConfirmButton,
  RubberBandContainer,
  SkeletonBlock,
  SkeletonHandoff,
  VelocitySlider,
} from "@/components/ui";

export default function SalvosPage() {
  const {
    hydrated,
    authenticated,
    watchlist,
    toggleWatchlist,
    updateWatchlistEntry,
    simulations,
    deleteSimulation,
  } = useWorkspace();

  const [tab, setTab] = useState<"watchlist" | "simulations">("watchlist");
  // Collapsed by default to keep cards lean and scannable
  const [expandedAlerts, setExpandedAlerts] = useState<Record<string, boolean>>(
    {},
  );

  const toggleAlertSettings = (productId: string) => {
    setExpandedAlerts((prev) => ({ ...prev, [productId]: !prev[productId] }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-violet-950 tracking-wide">
          SALVOS
        </h1>
        <p className="text-sm text-stone-500 mt-1">
          Watchlist e simulações de margem em um só lugar.
        </p>
      </div>

      {/* Tab Pill Glide */}
      <GlideTabs
        value={tab}
        onChange={setTab}
        ariaLabel="Alternar entre Watchlist e Simulações Salvas"
        options={[
          {
            value: "watchlist",
            label: "Watchlist",
            icon: <Bookmark className="h-3.5 w-3.5" />,
            badge: watchlist.length,
          },
          {
            value: "simulations",
            label: "Simulações",
            icon: <Calculator className="h-3.5 w-3.5" />,
            badge: simulations.length,
          },
        ]}
      />

      {/* Skeleton Handoff */}
      <SkeletonHandoff
        ready={hydrated}
        skeleton={
          <div className="space-y-3">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-stone-200 p-5 flex items-center justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <SkeletonBlock className="h-4 w-36 rounded-md" />
                  <SkeletonBlock className="h-5 w-72 rounded-md" />
                </div>
                <SkeletonBlock className="h-10 w-32 rounded-xl" />
              </div>
            ))}
          </div>
        }
      >
        {!authenticated ? (
          <div className="bg-white rounded-2xl border border-violet-200 p-10 text-center space-y-3">
            <h2 className="text-base font-bold text-stone-900">
              Faça login para acessar seus Salvos
            </h2>
            <p className="text-xs text-stone-500 max-w-md mx-auto">
              Sua Watchlist de produtos e simulações de margem ficam salvos na
              sua conta para você acompanhar de qualquer dispositivo.
            </p>
            <Link
              href="/login"
              className="pc-pressable inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold"
            >
              Entrar / Criar conta grátis
            </Link>
          </div>
        ) : tab === "watchlist" ? (
          watchlist.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-3">
              <p className="text-sm text-stone-600">
                Sua Watchlist ainda está vazia.
              </p>
              <Link
                href="/radar"
                className="pc-pressable inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold"
              >
                <Compass className="h-3.5 w-3.5" />
                Explorar Radar
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {watchlist.map((entry) => {
                const product = getProductById(entry.productId);
                if (!product) return null;
                const alertsOpen = Boolean(expandedAlerts[product.id]);

                return (
                  <div
                    key={entry.productId}
                    className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 hover:border-violet-300 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ScorePill score={product.opportunityScore} />
                          <MarketplaceBadge
                            marketplace={product.primaryMarketplace}
                            compact
                          />
                          <span className="text-[11px] text-stone-500 tabular-nums">
                            Alerta -{entry.alertDropPct}%
                          </span>
                        </div>
                        <Link
                          href={`/radar/${product.id}`}
                          className="text-base font-semibold text-stone-900 hover:text-violet-700 block truncate"
                        >
                          {product.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleAlertSettings(product.id)}
                          aria-expanded={alertsOpen}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-900 cursor-pointer"
                        >
                          <span>
                            {alertsOpen
                              ? "Recolher alertas"
                              : "Configurar alerta & nota"}
                          </span>
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition-transform duration-200 ${
                              alertsOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Link
                          href={`/calculadora?produto=${product.id}&custo=${entry.targetBuyCost || product.estimatedWholesaleCost}`}
                          className="pc-pressable inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold"
                        >
                          <Calculator className="h-3.5 w-3.5" />
                          Simular
                        </Link>
                        <HoldToConfirmButton
                          label="Segure p/ remover"
                          holdingLabel="Removendo..."
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                          onConfirm={() => toggleWatchlist(product.id)}
                          title="Segure para remover da Watchlist"
                        />
                      </div>
                    </div>

                    {/* Collapsed by default for a cleaner view */}
                    <ExpandablePanel open={alertsOpen}>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-stone-100 items-end">
                        <div>
                          <label className="block text-[11px] font-semibold text-stone-500 mb-1.5">
                            Custo-alvo (R$)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="0.50"
                            value={entry.targetBuyCost}
                            onChange={(e) =>
                              updateWatchlistEntry(product.id, {
                                targetBuyCost: Number(e.target.value) || 0,
                              })
                            }
                            className="w-full px-3 py-2 text-xs font-semibold tabular-nums rounded-xl border border-stone-200 focus:outline-none focus:border-violet-500"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-semibold text-stone-500 flex items-center justify-between gap-1">
                            <span className="inline-flex items-center gap-1">
                              <Bell className="h-3 w-3 text-violet-700" />
                              Alertar queda
                            </span>
                            <span className="text-violet-700 font-bold tabular-nums">
                              -{entry.alertDropPct}%
                            </span>
                          </label>
                          <VelocitySlider
                            min={1}
                            max={50}
                            step={1}
                            value={entry.alertDropPct}
                            onChange={(val) =>
                              updateWatchlistEntry(product.id, {
                                alertDropPct: val,
                              })
                            }
                            ariaLabel={`Percentual de queda de preço para alertar sobre ${product.name}`}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-stone-500 mb-1.5">
                            Anotação
                          </label>
                          <input
                            type="text"
                            value={entry.notes}
                            onChange={(e) =>
                              updateWatchlistEntry(product.id, {
                                notes: e.target.value,
                              })
                            }
                            placeholder="Ex.: Negociar frete CIF"
                            className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 focus:outline-none focus:border-violet-500"
                          />
                        </div>
                      </div>
                    </ExpandablePanel>
                  </div>
                );
              })}
            </div>
          )
        ) : simulations.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-3">
            <p className="text-sm text-stone-600">
              Nenhuma simulação salva ainda.
            </p>
            <Link
              href="/calculadora"
              className="pc-pressable inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold"
            >
              <Calculator className="h-3.5 w-3.5" />
              Abrir Calculadora
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
            <RubberBandContainer>
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead>
                  <tr className="bg-stone-50 border-b border-stone-200 text-stone-500">
                    <th className="py-3 px-4 font-semibold">Produto</th>
                    <th className="py-3 px-3 font-semibold">Canal</th>
                    <th className="py-3 px-3 font-semibold text-right">Venda</th>
                    <th className="py-3 px-3 font-semibold text-right">Custo</th>
                    <th className="py-3 px-3 font-semibold text-right">Lucro</th>
                    <th className="py-3 px-3 font-semibold text-right">Margem</th>
                    <th className="py-3 px-3 font-semibold">Saúde</th>
                    <th className="py-3 px-4 font-semibold text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {simulations.map((sim) => (
                    <tr key={sim.id} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-stone-900">
                          {sim.productName}
                        </div>
                        <div className="text-[11px] text-stone-500">
                          {sim.createdAt}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <MarketplaceBadge
                            marketplace={sim.result.marketplace}
                            compact
                          />
                          <span className="text-stone-600">
                            {
                              MARKETPLACE_FEE_RULES[sim.result.modality]
                                .shortLabel
                            }
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-medium">
                        {formatBRL(sim.result.salePrice)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-stone-600">
                        {formatBRL(sim.result.unitCost)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right tabular-nums font-bold ${
                          sim.result.netProfit > 0
                            ? "text-emerald-700"
                            : "text-rose-700"
                        }`}
                      >
                        {formatBRL(sim.result.netProfit)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-semibold">
                        {formatPct(sim.result.netMarginPct)}
                      </td>
                      <td className="py-3 px-3">
                        <MarginHealthBadge health={sim.result.health} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <HoldToConfirmButton
                          label="Segure p/ excluir"
                          holdingLabel="Excluindo..."
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                          onConfirm={() => deleteSimulation(sim.id)}
                          title="Segure para excluir esta simulação"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </RubberBandContainer>
          </div>
        )}
      </SkeletonHandoff>
    </div>
  );
}
