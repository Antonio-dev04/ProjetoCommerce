"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Crown,
  Lock,
  Sparkles,
  Zap,
} from "lucide-react";
import { PAID_PLANS, type PaidWorkspacePlan } from "@/lib/plans";
import { trackEvent } from "@/lib/analytics";
import { formatBRL } from "@/lib/margin-engine";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  MagneticButton,
  MaskReveal,
  SkeletonBlock,
  SkeletonHandoff,
} from "@/components/ui";

function PlanosContent() {
  const searchParams = useSearchParams();
  const returnStatus = searchParams.get("status");

  const {
    hydrated,
    authenticated,
    workspace,
    unlockedSupplierIds,
    unlockQuota,
    refreshWorkspace,
  } = useWorkspace();

  const [loadingPlan, setLoadingPlan] = useState<PaidWorkspacePlan | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (returnStatus === "approved") {
      void refreshWorkspace();
    }
  }, [returnStatus, refreshWorkspace]);

  const handleCheckout = async (plan: PaidWorkspacePlan) => {
    if (!authenticated) {
      window.location.href = "/login";
      return;
    }

    setError(null);
    setLoadingPlan(plan);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        checkoutUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.checkoutUrl) {
        setError(
          data.error || "Não foi possível iniciar o checkout no momento.",
        );
        return;
      }
      trackEvent("billing_checkout_started", { plan });
      window.location.href = data.checkoutUrl;
    } catch {
      setError("Erro de conexão ao iniciar o checkout.");
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <SkeletonHandoff
      ready={hydrated}
      skeleton={
        <div className="space-y-6">
          <SkeletonBlock className="h-10 w-64 rounded-xl" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[0, 1, 2].map((i) => (
              <SkeletonBlock key={i} className="h-96 rounded-2xl" />
            ))}
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl text-violet-950 tracking-wide flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-violet-700" />
              PLANOS & CRÉDITOS
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              Escolha a cota mensal de desbloqueios de fornecedores ideal para a
              sua operação.
            </p>
          </div>

          {authenticated && workspace && (
            <div className="rounded-xl bg-white border border-stone-200 px-4 py-2.5 text-xs text-stone-600 tabular-nums shrink-0">
              Plano atual:{" "}
              <strong className="capitalize text-violet-800">
                {workspace.plan}
              </strong>{" "}
              •{" "}
              <strong className="text-stone-900">
                {unlockedSupplierIds.length}/{unlockQuota}
              </strong>{" "}
              créditos usados
            </div>
          )}
        </div>

        {returnStatus === "approved" && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-2.5 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            Pagamento aprovado! Seus créditos mensais foram atualizados.
          </div>
        )}

        {returnStatus === "pending" && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-900">
            Pagamento em processamento (Pix ou boleto). Assim que compensar, seu
            plano será ativado automaticamente.
          </div>
        )}

        {returnStatus === "failure" && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-800">
            O pagamento não foi concluído. Você pode tentar novamente abaixo.
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PAID_PLANS.map((plan, idx) => {
            const isCurrent = authenticated && workspace?.plan === plan.id;
            const isLoading = loadingPlan === plan.id;
            return (
              <MaskReveal key={plan.id} direction="up" delayMs={idx * 60}>
                <article
                  className={`h-full rounded-2xl p-6 flex flex-col justify-between gap-6 border transition-colors ${
                    plan.highlighted
                      ? "bg-[#1e1136] text-white border-violet-700 shadow-lg"
                      : "bg-white text-stone-900 border-stone-200"
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                          plan.highlighted
                            ? "bg-yellow-400 text-[#1e1136]"
                            : "bg-violet-50 text-violet-800"
                        }`}
                      >
                        {plan.highlighted ? (
                          <Crown className="h-3.5 w-3.5" />
                        ) : (
                          <Zap className="h-3.5 w-3.5" />
                        )}
                        {plan.name}
                      </span>

                      <span
                        className={`text-xs font-semibold tabular-nums ${
                          plan.highlighted
                            ? "text-yellow-300"
                            : "text-violet-700"
                        }`}
                      >
                        {plan.credits} créditos/mês
                      </span>
                    </div>

                    <div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-bold tabular-nums">
                          {formatBRL(plan.monthlyPriceBRL)}
                        </span>
                        <span
                          className={`text-xs ${
                            plan.highlighted
                              ? "text-violet-200"
                              : "text-stone-500"
                          }`}
                        >
                          /mês
                        </span>
                      </div>
                      <p
                        className={`text-xs mt-1.5 ${
                          plan.highlighted
                            ? "text-violet-200/90"
                            : "text-stone-500"
                        }`}
                      >
                        {plan.tagline}
                      </p>
                    </div>

                    <ul className="space-y-2.5 text-xs pt-2 border-t border-current/10">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check
                            className={`h-4 w-4 shrink-0 mt-0.5 ${
                              plan.highlighted
                                ? "text-yellow-300"
                                : "text-emerald-600"
                            }`}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {isCurrent ? (
                    <div className="min-h-[42px] rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300 flex items-center justify-center text-xs font-bold">
                      Plano atual
                    </div>
                  ) : plan.highlighted ? (
                    <MagneticButton
                      onClick={() => void handleCheckout(plan.id)}
                      className="w-full min-h-[44px] rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#1e1136] text-xs font-bold"
                    >
                      {isLoading
                        ? "Abrindo checkout..."
                        : authenticated
                          ? `Assinar ${plan.name}`
                          : "Entrar para assinar"}
                    </MagneticButton>
                  ) : (
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => void handleCheckout(plan.id)}
                      className="pc-pressable w-full min-h-[44px] rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {isLoading
                        ? "Abrindo checkout..."
                        : authenticated
                          ? `Assinar ${plan.name}`
                          : "Entrar para assinar"}
                    </button>
                  )}
                </article>
              </MaskReveal>
            );
          })}
        </div>

        {!authenticated && (
          <div className="rounded-2xl border border-stone-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <span className="text-stone-600">
              Todo novo cadastro começa no plano <strong>Free</strong> com{" "}
              <strong className="tabular-nums">3</strong> créditos gratuitos.
            </span>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 font-semibold text-violet-700 hover:underline shrink-0"
            >
              <Lock className="h-3.5 w-3.5" />
              Criar conta grátis →
            </Link>
          </div>
        )}
      </div>
    </SkeletonHandoff>
  );
}

export default function PlanosPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <SkeletonBlock className="h-10 w-64 rounded-xl" />
        </div>
      }
    >
      <PlanosContent />
    </Suspense>
  );
}
