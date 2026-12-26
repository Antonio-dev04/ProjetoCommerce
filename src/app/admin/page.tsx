"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Factory,
  Flag,
  Link2,
  Percent,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
import { CATEGORIES } from "@/data/seed";
import { useWorkspace } from "@/context/WorkspaceContext";
import { formatBRL } from "@/lib/margin-engine";
import type { FeeRuleVersion } from "@/lib/margin-engine";
import {
  SUPPLIERS_CSV_TEMPLATE,
  parseSuppliersImportText,
} from "@/lib/supplier-import";
import {
  ConfirmPulseButton,
  ExpandablePanel,
  GlideTabs,
  HoldToConfirmButton,
  SkeletonBlock,
  SkeletonHandoff,
} from "@/components/ui";
import type {
  CategoryId,
  ListingModality,
  Supplier,
  SupplierReport,
} from "@/types/commerce";

type AdminTab = "suppliers" | "reports" | "fees" | "integrations";

interface MlJobItem {
  id: string;
  status: string;
  itemsUpdated: number;
  errorMessage?: string | null;
  startedAt: string;
  finishedAt?: string | null;
}

interface MlStatusData {
  configured: boolean;
  cronConfigured?: boolean;
  redirectUri?: string;
  connected: boolean;
  accountId: string | null;
  accountNickname: string | null;
  expiresAt: string | null;
  updatedAt: string | null;
  lastJob: MlJobItem | null;
  recentJobs?: MlJobItem[];
}

interface AdminReviewItem {
  id: string;
  supplierId: string;
  supplierName: string;
  authorName: string;
  authorPlan: string;
  rating: number;
  comment: string;
  status: "published" | "pending" | "hidden";
  createdAtLabel: string;
}

const REASON_LABELS: Record<SupplierReport["reason"], string> = {
  invalid_contact: "Contato inválido",
  no_nfe: "Sem NF-e",
  scam_suspicion: "Suspeita de golpe",
  outdated_prices: "Preços desatualizados",
  other: "Outro",
};

export default function AdminPage() {
  const { hydrated, authenticated, user } = useWorkspace();
  const isAdmin = authenticated && user?.role === "admin";

  const [tab, setTab] = useState<AdminTab>("suppliers");
  const [loading, setLoading] = useState(true);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [openReportsBySupplier, setOpenReportsBySupplier] = useState<
    Record<string, number>
  >({});
  const [reports, setReports] = useState<SupplierReport[]>([]);
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [feeRules, setFeeRules] = useState<FeeRuleVersion[]>([]);
  const [mlStatus, setMlStatus] = useState<MlStatusData | null>(null);
  const [mlConnectedBanner, setMlConnectedBanner] = useState(false);
  const [trendsPerCategory, setTrendsPerCategory] = useState(2);
  const [mlSyncSummary, setMlSyncSummary] = useState<string | null>(null);
  const [mlDiagnostics, setMlDiagnostics] = useState<
    Array<{ categoryId: string; step: string; status: number; detail?: string }>
  >([]);

  // New supplier panel
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCnpj, setNewCnpj] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newState, setNewState] = useState("SP");
  const [newHub, setNewHub] = useState("");
  const [newCategory, setNewCategory] = useState<CategoryId>("casa-cozinha");
  const [newMoqBRL, setNewMoqBRL] = useState(500);
  const [newMoqUnits, setNewMoqUnits] = useState(10);
  const [newWhatsapp, setNewWhatsapp] = useState("");
  const [newNfe, setNewNfe] = useState(true);
  const [newVerified, setNewVerified] = useState(true);
  const [newDescription, setNewDescription] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);

  // Bulk import panel
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importText, setImportText] = useState("");
  const [importResult, setImportResult] = useState<string | null>(null);
  const [channelSyncStatus, setChannelSyncStatus] = useState<string | null>(
    null,
  );
  const [syncingChannel, setSyncingChannel] = useState<
    "amazon" | "shopee" | null
  >(null);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [supRes, repRes, feeRes, mlRes] = await Promise.all([
        fetch("/api/admin/suppliers", { cache: "no-store" }),
        fetch("/api/admin/reports", { cache: "no-store" }),
        fetch("/api/fee-rules", { cache: "no-store" }),
        fetch("/api/integrations/mercadolivre/status", { cache: "no-store" }),
      ]);

      if (supRes.ok) {
        const supData = (await supRes.json()) as {
          items?: Supplier[];
          openReportsBySupplier?: Record<string, number>;
        };
        setSuppliers(supData.items ?? []);
        setOpenReportsBySupplier(supData.openReportsBySupplier ?? {});
      }

      if (repRes.ok) {
        const repData = (await repRes.json()) as {
          reports?: SupplierReport[];
          reviews?: AdminReviewItem[];
        };
        setReports(repData.reports ?? []);
        setReviews(repData.reviews ?? []);
      }

      if (feeRes.ok) {
        const feeData = (await feeRes.json()) as {
          rules?: Record<ListingModality, FeeRuleVersion>;
        };
        if (feeData.rules) {
          setFeeRules(Object.values(feeData.rules));
        }
      }

      if (mlRes.ok) {
        const mlData = (await mlRes.json()) as MlStatusData;
        setMlStatus(mlData);
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "integrations") {
      setTab("integrations");
    }
    if (params.get("ml") === "connected") {
      setMlConnectedBanner(true);
    }
  }, []);

  useEffect(() => {
    if (hydrated) {
      void loadAdminData();
    }
  }, [hydrated, loadAdminData]);

  const parsedImport = useMemo(() => {
    if (!importText.trim()) return { items: [], errors: [] };
    return parseSuppliersImportText(importText);
  }, [importText]);

  const activeCount = suppliers.filter((s) => s.status !== "suspended").length;
  const suspendedCount = suppliers.filter(
    (s) => s.status === "suspended",
  ).length;
  const openReportCount = reports.filter((r) => r.status === "open").length;

  const handleToggleSupplierStatus = async (supplier: Supplier) => {
    const nextStatus = supplier.status === "suspended" ? "active" : "suspended";
    const res = await fetch(
      `/api/admin/suppliers/${encodeURIComponent(supplier.id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      },
    );
    if (res.ok) {
      setSuppliers((prev) =>
        prev.map((s) =>
          s.id === supplier.id ? { ...s, status: nextStatus } : s,
        ),
      );
    }
  };

  const handleDeleteSupplier = async (supplierId: string) => {
    const res = await fetch(
      `/api/admin/suppliers/${encodeURIComponent(supplierId)}`,
      { method: "DELETE" },
    );
    if (res.ok) {
      setSuppliers((prev) => prev.filter((s) => s.id !== supplierId));
      setReports((prev) => prev.filter((r) => r.supplierId !== supplierId));
      setReviews((prev) => prev.filter((r) => r.supplierId !== supplierId));
      setOpenReportsBySupplier((prev) => {
        const next = { ...prev };
        delete next[supplierId];
        return next;
      });
    }
  };

  const handleCreateSupplier = async (): Promise<boolean> => {
    if (!newName.trim()) return false;
    setCreateError(null);
    const res = await fetch("/api/admin/suppliers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName.trim(),
        cnpj: newCnpj.trim(),
        cnpjVerified: newVerified,
        city: newCity.trim(),
        state: newState.trim().toUpperCase(),
        hub: newHub.trim(),
        categories: [newCategory],
        tags: [],
        moqBRL: Number(newMoqBRL) || 0,
        moqUnits: Number(newMoqUnits) || 1,
        issuesNFe: newNfe,
        shipsNationwide: true,
        avgDispatchDays: 2,
        whatsapp: newWhatsapp.trim(),
        websiteUrl: "",
        instagramHandle: "",
        priceTier: "intermediario",
        description: newDescription.trim(),
        status: "active",
      }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setCreateError(data.error || "Não foi possível salvar o fornecedor.");
      return false;
    }
    setNewName("");
    setNewCnpj("");
    setNewCity("");
    setNewHub("");
    setNewWhatsapp("");
    setNewDescription("");
    await loadAdminData();
    window.setTimeout(() => setShowNewForm(false), 700);
    return true;
  };

  const handleBulkImport = async (): Promise<boolean> => {
    if (parsedImport.items.length === 0) return false;
    setImportResult(null);
    const res = await fetch("/api/admin/suppliers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: parsedImport.items }),
    });
    if (!res.ok) {
      setImportResult("Falha ao importar fornecedores.");
      return false;
    }
    const data = (await res.json()) as {
      created: number;
      updated: number;
      total: number;
    };
    setImportResult(
      `Importação concluída: ${data.created} criados, ${data.updated} atualizados.`,
    );
    setImportText("");
    await loadAdminData();
    return true;
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SUPPLIERS_CSV_TEMPLATE], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "suppliers-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReportAction = async (
    reportId: string,
    status: "reviewed" | "dismissed",
    suspendSupplier?: boolean,
  ) => {
    const res = await fetch(
      `/api/admin/reports/${encodeURIComponent(reportId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, suspendSupplier }),
      },
    );
    if (res.ok) {
      await loadAdminData();
    }
  };

  const handleToggleReviewStatus = async (review: AdminReviewItem) => {
    const nextStatus = review.status === "hidden" ? "published" : "hidden";
    const res = await fetch(
      `/api/admin/reviews/${encodeURIComponent(review.id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      },
    );
    if (res.ok) {
      setReviews((prev) =>
        prev.map((r) =>
          r.id === review.id ? { ...r, status: nextStatus } : r,
        ),
      );
    }
  };

  const handleSaveFeeRule = async (rule: FeeRuleVersion): Promise<boolean> => {
    const res = await fetch(
      `/api/admin/fee-rules/${encodeURIComponent(rule.modality)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          version: rule.version,
          effectiveFrom: rule.effectiveFrom,
          defaultShippingBRL: rule.defaultShippingBRL,
          commissionCapBRL: rule.commissionCapBRL ?? null,
          minCommissionBRL: rule.minCommissionBRL ?? null,
          categoryCommissions: rule.categoryCommissions,
        }),
      },
    );
    return res.ok;
  };

  const handleSyncMlRadar = async (): Promise<boolean> => {
    setMlSyncSummary(null);
    setMlDiagnostics([]);
    const res = await fetch("/api/integrations/mercadolivre/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trendsPerCategory, syncFees: true }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      itemsUpdated?: number;
      diagnostics?: Array<{
        categoryId: string;
        step: string;
        status: number;
        detail?: string;
      }>;
      error?: string;
    };
    if (!res.ok) {
      setMlSyncSummary(data.error || "Falha ao sincronizar Radar do Mercado Livre.");
      return false;
    }
    setMlSyncSummary(
      `Sincronização concluída: ${data.itemsUpdated ?? 0} produtos atualizados no Radar.`,
    );
    setMlDiagnostics(data.diagnostics ?? []);
    await loadAdminData();
    return true;
  };

  const handleSyncMlFees = async (): Promise<boolean> => {
    setMlSyncSummary(null);
    setMlDiagnostics([]);
    const res = await fetch("/api/integrations/mercadolivre/sync-fees", {
      method: "POST",
    });
    const data = (await res.json().catch(() => ({}))) as {
      updated?: boolean;
      effectiveFrom?: string;
      diagnostics?: Array<{
        categoryId: string;
        mlCategoryId: string;
        status: number;
        classicPct: number | null;
        premiumPct: number | null;
        detail?: string;
      }>;
      error?: string;
    };
    if (!res.ok) {
      setMlSyncSummary(data.error || "Falha ao sincronizar tarifas do Mercado Livre.");
      return false;
    }
    setMlSyncSummary(
      data.updated
        ? `Tarifas oficiais atualizadas (${data.effectiveFrom ?? "hoje"}).`
        : "Nenhuma tarifa retornada pela API do Mercado Livre.",
    );
    setMlDiagnostics(
      (data.diagnostics ?? []).map((d) => ({
        categoryId: d.categoryId,
        step: `listing_prices:${d.mlCategoryId}`,
        status: d.status,
        detail:
          d.detail ??
          `Clássico: ${d.classicPct ?? "-"}% | Premium: ${d.premiumPct ?? "-"}%`,
      })),
    );
    await loadAdminData();
    return true;
  };

  const handleDisconnectMl = async () => {
    const res = await fetch("/api/integrations/mercadolivre/disconnect", {
      method: "POST",
    });
    if (res.ok) {
      setMlConnectedBanner(false);
      setMlSyncSummary("Conta do Mercado Livre desconectada.");
      await loadAdminData();
    }
  };

  const handlePurgeSeedProducts = async () => {
    const res = await fetch("/api/admin/products/purge-seed", {
      method: "POST",
    });
    const data = (await res.json().catch(() => ({}))) as {
      removed?: number;
      error?: string;
    };
    if (!res.ok) {
      setMlSyncSummary(data.error || "Falha ao remover produtos de teste.");
      return;
    }
    setMlSyncSummary(
      `${data.removed ?? 0} produtos de teste removidos do banco. Apenas produtos reais permanecem no Radar.`,
    );
  };

  const handleSyncChannel = async (channel: "amazon" | "shopee") => {
    setSyncingChannel(channel);
    setChannelSyncStatus(null);
    try {
      const res = await fetch("/api/integrations/channels/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, limitPerCategory: 2 }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        results?: Array<{ channel: string; itemsUpdated: number }>;
        error?: string;
      };
      if (!res.ok) {
        setChannelSyncStatus(data.error || "Falha ao sincronizar canal.");
        return;
      }
      const summary = (data.results ?? [])
        .map((r) => `${r.channel.toUpperCase()}: ${r.itemsUpdated} itens`)
        .join(" • ");
      setChannelSyncStatus(`Sincronizado (${summary})`);
    } finally {
      setSyncingChannel(null);
    }
  };

  if (hydrated && !isAdmin) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-3 max-w-lg mx-auto">
        <ShieldAlert className="h-10 w-10 text-amber-500 mx-auto" />
        <h1 className="text-lg font-bold text-stone-900">
          Acesso restrito ao Admin
        </h1>
        <p className="text-xs text-stone-500">
          Faça login com uma conta de administrador da plataforma para gerenciar
          fornecedores, reportes e regras de taxas.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold"
        >
          Ir para Login
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-violet-950 tracking-wide flex items-center gap-2">
            <Shield className="h-6 w-6 text-violet-700" />
            PAINEL ADMIN
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Curadoria de fornecedores, moderação de reportes e regras de taxas.
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <div className="text-xs text-stone-500">Fornecedores Ativos</div>
          <div className="text-2xl font-bold text-stone-900 tabular-nums mt-1">
            {activeCount}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <div className="text-xs text-stone-500">Suspensos</div>
          <div className="text-2xl font-bold text-rose-600 tabular-nums mt-1">
            {suspendedCount}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <div className="text-xs text-stone-500">Reportes em Aberto</div>
          <div className="text-2xl font-bold text-amber-600 tabular-nums mt-1">
            {openReportCount}
          </div>
        </div>
      </div>

      <GlideTabs<AdminTab>
        value={tab}
        onChange={setTab}
        options={[
          {
            value: "suppliers",
            label: "Fornecedores",
            icon: <Factory className="h-3.5 w-3.5" />,
          },
          {
            value: "reports",
            label: `Reportes & Reviews (${openReportCount})`,
            icon: <Flag className="h-3.5 w-3.5" />,
          },
          {
            value: "fees",
            label: "Regras de Taxas",
            icon: <Percent className="h-3.5 w-3.5" />,
          },
          {
            value: "integrations",
            label: "Integrações ML",
            icon: <Link2 className="h-3.5 w-3.5" />,
          },
        ]}
      />

      <SkeletonHandoff
        ready={hydrated && !loading}
        skeleton={
          <div className="space-y-3">
            <SkeletonBlock className="h-24 w-full rounded-2xl" />
            <SkeletonBlock className="h-24 w-full rounded-2xl" />
          </div>
        }
      >
        {tab === "suppliers" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowNewForm((v) => !v);
                  setShowImportPanel(false);
                }}
                className="pc-pressable inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Novo Fornecedor
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowImportPanel((v) => !v);
                  setShowNewForm(false);
                }}
                className="pc-pressable inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Importar em Lote (CSV/JSON)
              </button>
              <button
                type="button"
                disabled={syncingChannel !== null}
                onClick={() => void handleSyncChannel("amazon")}
                className="pc-pressable inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {syncingChannel === "amazon"
                  ? "Sincronizando Amazon..."
                  : "Sync Amazon BR"}
              </button>
              <button
                type="button"
                disabled={syncingChannel !== null}
                onClick={() => void handleSyncChannel("shopee")}
                className="pc-pressable inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {syncingChannel === "shopee"
                  ? "Sincronizando Shopee..."
                  : "Sync Shopee BR"}
              </button>
            </div>
            {channelSyncStatus && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                {channelSyncStatus}
              </div>
            )}

            <ExpandablePanel open={showNewForm}>
              <div className="bg-white rounded-2xl border border-violet-200 p-5 space-y-3">
                <h2 className="text-sm font-bold text-stone-900">
                  Cadastrar Fornecedor
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Nome fantasia *"
                    className="px-3 py-2 rounded-xl border border-stone-200"
                  />
                  <input
                    value={newCnpj}
                    onChange={(e) => setNewCnpj(e.target.value)}
                    placeholder="CNPJ"
                    className="px-3 py-2 rounded-xl border border-stone-200"
                  />
                  <input
                    value={newWhatsapp}
                    onChange={(e) => setNewWhatsapp(e.target.value)}
                    placeholder="WhatsApp (ex: 5511999990000)"
                    className="px-3 py-2 rounded-xl border border-stone-200"
                  />
                  <input
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    placeholder="Cidade"
                    className="px-3 py-2 rounded-xl border border-stone-200"
                  />
                  <input
                    value={newState}
                    onChange={(e) => setNewState(e.target.value)}
                    placeholder="UF"
                    maxLength={2}
                    className="px-3 py-2 rounded-xl border border-stone-200"
                  />
                  <input
                    value={newHub}
                    onChange={(e) => setNewHub(e.target.value)}
                    placeholder="Polo (ex: 25 de Março)"
                    className="px-3 py-2 rounded-xl border border-stone-200"
                  />
                  <select
                    value={newCategory}
                    onChange={(e) =>
                      setNewCategory(e.target.value as CategoryId)
                    }
                    className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={newMoqBRL}
                    onChange={(e) => setNewMoqBRL(Number(e.target.value))}
                    placeholder="MOQ (R$)"
                    className="px-3 py-2 rounded-xl border border-stone-200"
                  />
                  <input
                    type="number"
                    value={newMoqUnits}
                    onChange={(e) => setNewMoqUnits(Number(e.target.value))}
                    placeholder="Mín. unidades"
                    className="px-3 py-2 rounded-xl border border-stone-200"
                  />
                </div>
                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Descrição comercial..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4 text-xs text-stone-700">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newVerified}
                        onChange={(e) => setNewVerified(e.target.checked)}
                      />
                      CNPJ Verificado
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newNfe}
                        onChange={(e) => setNewNfe(e.target.checked)}
                      />
                      Emite NF-e
                    </label>
                  </div>
                  <ConfirmPulseButton
                    idleLabel="Salvar Fornecedor"
                    confirmedLabel="Salvo!"
                    disabled={!newName.trim()}
                    onConfirm={handleCreateSupplier}
                    className="bg-violet-700 hover:bg-violet-600 text-white"
                  />
                </div>
                {createError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {createError}
                  </div>
                )}
              </div>
            </ExpandablePanel>

            <ExpandablePanel open={showImportPanel}>
              <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-stone-900">
                      Importação em Lote (CSV ou JSON)
                    </h2>
                    <p className="text-xs text-stone-500">
                      Cole o conteúdo CSV/JSON ou carregue um arquivo (até 200
                      por lote).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Baixar modelo CSV
                  </button>
                </div>

                <input
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    file.text().then(setImportText).catch(() => {});
                  }}
                  className="text-xs text-stone-600"
                />

                <textarea
                  rows={5}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Cole aqui o CSV com cabeçalho ou um array JSON..."
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-stone-200"
                />

                {importText.trim() && (
                  <div className="text-xs text-stone-600 space-y-1">
                    <div>
                      Válidos para importar:{" "}
                      <strong className="text-emerald-700">
                        {parsedImport.items.length}
                      </strong>
                      {parsedImport.errors.length > 0 && (
                        <span className="text-rose-600 ml-3">
                          Erros: {parsedImport.errors.length} (
                          {parsedImport.errors[0]})
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {importResult && (
                  <div className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                    {importResult}
                  </div>
                )}

                <div className="flex justify-end">
                  <ConfirmPulseButton
                    idleLabel={`Importar (${parsedImport.items.length})`}
                    confirmedLabel="Importado!"
                    disabled={parsedImport.items.length === 0}
                    onConfirm={handleBulkImport}
                    className="bg-violet-700 hover:bg-violet-600 text-white"
                  />
                </div>
              </div>
            </ExpandablePanel>

            <div className="bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100">
              {suppliers.map((sup) => {
                const openReps = openReportsBySupplier[sup.id] ?? 0;
                const isSuspended = sup.status === "suspended";
                return (
                  <div
                    key={sup.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-stone-900">
                          {sup.name}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            isSuspended
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          }`}
                        >
                          {isSuspended ? "Suspenso" : "Ativo"}
                        </span>
                        {openReps > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 tabular-nums">
                            <AlertTriangle className="h-3 w-3" />
                            {openReps} reporte(s)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-stone-500 tabular-nums">
                        {sup.city}/{sup.state} • MOQ {formatBRL(sup.moqBRL)} •
                        CNPJ: {sup.cnpj || "—"}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleToggleSupplierStatus(sup)}
                        className={`pc-pressable inline-flex items-center justify-center min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer shrink-0 ${
                          isSuspended
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                            : "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
                        }`}
                      >
                        {isSuspended ? "Reativar" : "Suspender"}
                      </button>
                      <HoldToConfirmButton
                        label="Segure p/ excluir"
                        holdingLabel="Excluindo..."
                        icon={<Trash2 className="h-3.5 w-3.5" />}
                        onConfirm={() => void handleDeleteSupplier(sup.id)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "reports" && (
          <div className="space-y-6">
            <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
              <h2 className="text-sm font-bold text-stone-900">
                Denúncias de Fornecedores
              </h2>
              {reports.length === 0 ? (
                <p className="text-xs text-stone-500">
                  Nenhum reporte registrado até o momento.
                </p>
              ) : (
                <div className="divide-y divide-stone-100">
                  {reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <strong className="text-stone-900">
                            {rep.supplierName}
                          </strong>
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                            {REASON_LABELS[rep.reason]}
                          </span>
                          <span className="text-stone-400">
                            {rep.createdAt} • {rep.reporterName}
                          </span>
                          <span className="uppercase text-[10px] font-bold text-stone-500">
                            [{rep.status}]
                          </span>
                        </div>
                        {rep.details && (
                          <p className="text-xs text-stone-600">
                            {rep.details}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            void handleReportAction(rep.id, "reviewed", true)
                          }
                          className="px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
                        >
                          Suspender fornecedor
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleReportAction(rep.id, "reviewed")
                          }
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
                        >
                          Marcar revisado
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleReportAction(rep.id, "dismissed")
                          }
                          className="px-3 py-1.5 rounded-lg border border-stone-200 text-stone-600 text-xs font-medium hover:bg-stone-50 cursor-pointer"
                        >
                          Dispensar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
              <h2 className="text-sm font-bold text-stone-900">
                Avaliações da Comunidade
              </h2>
              <div className="divide-y divide-stone-100">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <strong className="text-stone-900">
                          {rev.supplierName}
                        </strong>
                        <span className="text-amber-600 font-semibold">
                          ★ {rev.rating}
                        </span>
                        <span className="text-stone-500">
                          por {rev.authorName} ({rev.createdAtLabel})
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            rev.status === "hidden"
                              ? "bg-stone-100 text-stone-500"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {rev.status}
                        </span>
                      </div>
                      <p className="text-xs text-stone-600 italic">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleToggleReviewStatus(rev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer shrink-0"
                    >
                      {rev.status === "hidden" ? (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          Publicar
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          Ocultar
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {tab === "fees" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {feeRules.map((rule) => (
              <div
                key={rule.modality}
                className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900">
                      {rule.label}
                    </h3>
                    <p className="text-xs text-stone-500">{rule.description}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="h-3 w-3" />
                    Ativa
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <label className="space-y-1">
                    <span className="text-stone-500">Versão</span>
                    <input
                      value={rule.version}
                      onChange={(e) =>
                        setFeeRules((prev) =>
                          prev.map((r) =>
                            r.modality === rule.modality
                              ? { ...r, version: e.target.value }
                              : r,
                          ),
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 tabular-nums"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-stone-500">Frete padrão (R$)</span>
                    <input
                      type="number"
                      step="0.5"
                      value={rule.defaultShippingBRL}
                      onChange={(e) =>
                        setFeeRules((prev) =>
                          prev.map((r) =>
                            r.modality === rule.modality
                              ? {
                                  ...r,
                                  defaultShippingBRL: Number(e.target.value),
                                }
                              : r,
                          ),
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 tabular-nums"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-stone-500">Teto comissão (R$)</span>
                    <input
                      type="number"
                      value={rule.commissionCapBRL ?? ""}
                      placeholder="Sem teto"
                      onChange={(e) =>
                        setFeeRules((prev) =>
                          prev.map((r) =>
                            r.modality === rule.modality
                              ? {
                                  ...r,
                                  commissionCapBRL:
                                    e.target.value === ""
                                      ? undefined
                                      : Number(e.target.value),
                                }
                              : r,
                          ),
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 tabular-nums"
                    />
                  </label>
                </div>

                <div className="flex justify-end pt-2 border-t border-stone-100">
                  <ConfirmPulseButton
                    idleLabel="Salvar Regra"
                    confirmedLabel="Salva!"
                    onConfirm={() => handleSaveFeeRule(rule)}
                    className="bg-violet-700 hover:bg-violet-600 text-white"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "integrations" && (
          <div className="space-y-4">
            {mlConnectedBanner && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  Conta do Mercado Livre autorizada com sucesso! Agora você pode
                  sincronizar o Radar e as tarifas oficiais.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white rounded-2xl border border-stone-200 p-4">
                <div className="text-xs text-stone-500">Credenciais App</div>
                <div className="text-sm font-bold text-stone-900 mt-1">
                  {mlStatus?.configured ? "Configuradas" : "Pendentes (.env)"}
                </div>
                <div className="text-[11px] text-stone-400 mt-1 truncate">
                  {mlStatus?.redirectUri ?? "ML_REDIRECT_URI"}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-stone-200 p-4">
                <div className="text-xs text-stone-500">Conexão OAuth</div>
                <div className="text-sm font-bold text-stone-900 mt-1">
                  {mlStatus?.connected
                    ? `@${mlStatus.accountNickname || mlStatus.accountId || "Conectado"}`
                    : "Não conectada"}
                </div>
                <div className="text-[11px] text-stone-400 tabular-nums mt-1">
                  {mlStatus?.expiresAt
                    ? `Expira: ${new Date(mlStatus.expiresAt).toLocaleString("pt-BR")}`
                    : "Clique em Conectar abaixo"}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-stone-200 p-4">
                <div className="text-xs text-stone-500">Cron Automático</div>
                <div className="text-sm font-bold text-stone-900 mt-1">
                  {mlStatus?.cronConfigured ? "CRON_SECRET ativo" : "Pendente"}
                </div>
                <div className="text-[11px] text-stone-400 mt-1">
                  Diário às 06:00 UTC (03:00 BRT)
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="/api/auth/mercadolivre/login"
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold transition-colors"
                >
                  <Link2 className="h-4 w-4" />
                  {mlStatus?.connected
                    ? "Reconectar Mercado Livre"
                    : "Conectar Mercado Livre"}
                </a>

                <div className="flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-xl px-3 min-h-[44px]">
                  <span className="text-xs text-stone-600">Itens/cat:</span>
                  <select
                    value={trendsPerCategory}
                    onChange={(e) => setTrendsPerCategory(Number(e.target.value))}
                    className="bg-transparent text-xs font-semibold text-stone-900 tabular-nums focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <ConfirmPulseButton
                  idleLabel="Sincronizar Radar Agora"
                  confirmedLabel="Sincronizado!"
                  onConfirm={handleSyncMlRadar}
                  className="min-h-[44px] bg-violet-700 hover:bg-violet-600 text-white"
                />

                <ConfirmPulseButton
                  idleLabel="Sincronizar Tarifas ML"
                  confirmedLabel="Tarifas Atualizadas!"
                  onConfirm={handleSyncMlFees}
                  className="min-h-[44px] bg-stone-900 hover:bg-stone-800 text-white"
                />

                {mlStatus?.connected && (
                  <HoldToConfirmButton
                    label="Segure para Desconectar"
                    holdingLabel="Desconectando..."
                    onConfirm={handleDisconnectMl}
                    className="min-h-[44px] bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200"
                  />
                )}

                <HoldToConfirmButton
                  label="Segure para Limpar Produtos de Teste"
                  holdingLabel="Removendo..."
                  onConfirm={handlePurgeSeedProducts}
                  className="min-h-[44px] bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200"
                />
              </div>

              {mlSyncSummary && (
                <div className="text-xs font-medium text-violet-900 bg-violet-50 border border-violet-200 rounded-xl px-3.5 py-2.5">
                  {mlSyncSummary}
                </div>
              )}

              <ExpandablePanel open={mlDiagnostics.length > 0}>
                <div className="border-t border-stone-100 pt-3 space-y-1.5">
                  <div className="text-xs font-semibold text-stone-700">
                    Diagnóstico da última execução
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-1 text-[11px] font-mono">
                    {mlDiagnostics.map((d, idx) => (
                      <div
                        key={`${d.categoryId}-${d.step}-${idx}`}
                        className="flex items-center justify-between gap-2 bg-stone-50 rounded-lg px-2.5 py-1.5"
                      >
                        <span className="text-stone-700">
                          [{d.categoryId}] {d.step}
                        </span>
                        <span className="text-stone-500 truncate max-w-md">
                          HTTP {d.status} — {d.detail}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </ExpandablePanel>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 text-violet-700" />
                  Últimas Execuções (Ingestion Jobs)
                </h2>
              </div>

              {(mlStatus?.recentJobs ?? []).length === 0 ? (
                <p className="text-xs text-stone-500">
                  Nenhuma sincronização registrada ainda.
                </p>
              ) : (
                <div className="space-y-2">
                  {(mlStatus?.recentJobs ?? []).map((job) => (
                    <div
                      key={job.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-stone-50 rounded-xl px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            job.status === "completed"
                              ? "bg-emerald-100 text-emerald-800"
                              : job.status === "failed"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {job.status}
                        </span>
                        <span className="font-semibold text-stone-800 tabular-nums">
                          {job.itemsUpdated} itens
                        </span>
                        {job.errorMessage && (
                          <span className="text-rose-600 truncate max-w-xs">
                            {job.errorMessage}
                          </span>
                        )}
                      </div>
                      <span className="text-stone-400 tabular-nums text-[11px]">
                        {new Date(job.startedAt).toLocaleString("pt-BR")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </SkeletonHandoff>
    </div>
  );
}
