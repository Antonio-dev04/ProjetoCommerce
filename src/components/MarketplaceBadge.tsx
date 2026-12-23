import React from "react";
import { MARKETPLACE_META } from "@/data/seed";
import type {
  CompetitionLevel,
  MarginHealth,
  MarketplaceId,
  TrendStatus,
} from "@/types/commerce";

export function MarketplaceBadge({
  marketplace,
  compact = false,
}: {
  marketplace: MarketplaceId;
  compact?: boolean;
}) {
  const meta = MARKETPLACE_META[marketplace];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {compact ? meta.shortName : meta.name}
    </span>
  );
}

export function TrendBadge({
  status,
  growthPct,
}: {
  status: TrendStatus;
  growthPct?: number;
}) {
  const styles: Record<TrendStatus, { label: string; cls: string }> = {
    explosao: {
      label: "Explosão",
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    em_alta: {
      label: "Em Alta",
      cls: "bg-violet-50 text-violet-700 border-violet-200",
    },
    estavel: {
      label: "Estável",
      cls: "bg-stone-100 text-stone-700 border-stone-200",
    },
  };
  const cfg = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border tabular-nums ${cfg.cls}`}
    >
      {cfg.label}
      {typeof growthPct === "number" && (
        <span className="font-semibold">+{growthPct}%</span>
      )}
    </span>
  );
}

export function CompetitionBadge({ level }: { level: CompetitionLevel }) {
  const cfg: Record<CompetitionLevel, { label: string; cls: string }> = {
    baixa: {
      label: "Concorrência Baixa",
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    media: {
      label: "Concorrência Média",
      cls: "bg-amber-50 text-amber-800 border-amber-200",
    },
    alta: {
      label: "Concorrência Alta",
      cls: "bg-rose-50 text-rose-700 border-rose-200",
    },
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${cfg[level].cls}`}
    >
      {cfg[level].label}
    </span>
  );
}

export function ScorePill({ score }: { score: number }) {
  const cls =
    score >= 90
      ? "bg-yellow-400 text-[#1e1136]"
      : score >= 80
        ? "bg-violet-700 text-white"
        : "bg-stone-800 text-white";
  return (
    <span
      className={`inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums shadow-xs ${cls}`}
      title="Score de Oportunidade (0-100)"
    >
      {score}
    </span>
  );
}

export function MarginHealthBadge({ health }: { health: MarginHealth }) {
  const map: Record<MarginHealth, { label: string; cls: string }> = {
    excelente: {
      label: "Margem Excelente",
      cls: "bg-emerald-100 text-emerald-800 border-emerald-200",
    },
    saudavel: {
      label: "Margem Saudável",
      cls: "bg-sky-100 text-sky-800 border-sky-200",
    },
    apertada: {
      label: "Margem Apertada",
      cls: "bg-amber-100 text-amber-900 border-amber-200",
    },
    prejuizo: {
      label: "Prejuízo",
      cls: "bg-rose-100 text-rose-800 border-rose-200",
    },
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${map[health].cls}`}
    >
      {map[health].label}
    </span>
  );
}
