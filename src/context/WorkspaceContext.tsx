"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { PLAN_UNLOCK_QUOTAS } from "@/lib/plans";
import type {
  SavedSimulation,
  SupplierReview,
  TaxRegime,
  WatchlistEntry,
} from "@/types/commerce";

const DEFAULT_UNLOCK_QUOTA = PLAN_UNLOCK_QUOTAS.free;
const GUEST_STORAGE_KEY = "pc_guest_state_v1";

function loadGuestState(): PersistedState {
  if (typeof window === "undefined") return INITIAL_STATE;
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
      simulations: Array.isArray(parsed.simulations) ? parsed.simulations : [],
      unlockedSupplierIds: Array.isArray(parsed.unlockedSupplierIds)
        ? parsed.unlockedSupplierIds
        : [],
      customReviews:
        parsed.customReviews && typeof parsed.customReviews === "object"
          ? parsed.customReviews
          : {},
      defaultTaxRegime: parsed.defaultTaxRegime ?? "simples",
      defaultTaxRatePct:
        typeof parsed.defaultTaxRatePct === "number"
          ? parsed.defaultTaxRatePct
          : 6,
    };
  } catch {
    return INITIAL_STATE;
  }
}

function saveGuestState(next: PersistedState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

interface WorkspaceUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface WorkspaceMeta {
  id: string;
  name: string;
  slug: string;
  plan: "free" | "starter" | "pro" | "scale";
  monthlyUnlockQuota: number;
}

interface PersistedState {
  watchlist: WatchlistEntry[];
  simulations: SavedSimulation[];
  unlockedSupplierIds: string[];
  customReviews: Record<string, SupplierReview[]>;
  defaultTaxRegime: TaxRegime;
  defaultTaxRatePct: number;
}

const INITIAL_STATE: PersistedState = {
  watchlist: [],
  simulations: [],
  unlockedSupplierIds: [],
  customReviews: {},
  defaultTaxRegime: "simples",
  defaultTaxRatePct: 6,
};

export interface UnlockSupplierResult {
  ok: boolean;
  requiresAuth?: boolean;
  error?: string;
  contact?: {
    whatsapp: string;
    websiteUrl: string;
    instagramHandle: string;
  };
}

interface WorkspaceContextValue extends PersistedState {
  hydrated: boolean;
  authenticated: boolean;
  user: WorkspaceUser | null;
  workspace: WorkspaceMeta | null;
  unlockQuota: number;
  refreshWorkspace: () => Promise<void>;
  logout: () => Promise<void>;
  toggleWatchlist: (productId: string, defaultBuyCost?: number) => void;
  updateWatchlistEntry: (
    productId: string,
    patch: Partial<Omit<WatchlistEntry, "productId">>,
  ) => void;
  isWatched: (productId: string) => boolean;
  saveSimulation: (sim: Omit<SavedSimulation, "id" | "createdAt">) => void;
  deleteSimulation: (id: string) => void;
  unlockSupplier: (supplierId: string) => Promise<UnlockSupplierResult>;
  isSupplierUnlocked: (supplierId: string) => boolean;
  addSupplierReview: (
    supplierId: string,
    review: Omit<SupplierReview, "id" | "createdAt">,
  ) => void;
  setDefaultTax: (regime: TaxRegime, ratePct: number) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

interface WorkspaceApiResponse {
  authenticated: boolean;
  user: WorkspaceUser | null;
  workspace: WorkspaceMeta;
  unlockQuota: number;
  defaultTaxRegime: TaxRegime;
  defaultTaxRatePct: number;
  watchlist: WatchlistEntry[];
  simulations: SavedSimulation[];
  unlockedSupplierIds: string[];
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState<WorkspaceUser | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceMeta | null>(null);
  const [unlockQuota, setUnlockQuota] = useState(DEFAULT_UNLOCK_QUOTA);

  const refreshWorkspace = useCallback(async () => {
    try {
      const res = await fetch("/api/workspace", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as WorkspaceApiResponse;
      setAuthenticated(data.authenticated);
      setUser(data.user);
      setWorkspace(data.workspace);
      setUnlockQuota(data.unlockQuota ?? DEFAULT_UNLOCK_QUOTA);
      if (data.authenticated) {
        setState((prev) => ({
          ...prev,
          watchlist: data.watchlist ?? [],
          simulations: data.simulations ?? [],
          unlockedSupplierIds: data.unlockedSupplierIds ?? [],
          defaultTaxRegime: data.defaultTaxRegime ?? "simples",
          defaultTaxRatePct: data.defaultTaxRatePct ?? 6,
        }));
      } else {
        setState(loadGuestState());
      }
    } catch {
      // Keep local guest state isolated if network is temporarily unavailable
      setState(loadGuestState());
    } finally {
      setHydrated(true);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Proceed to refresh state
    }
    setAuthenticated(false);
    setUser(null);
    setWorkspace(null);
    setState(loadGuestState());
  }, []);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  const toggleWatchlist = useCallback(
    (productId: string, defaultBuyCost = 0) => {
      const currentlyWatched = state.watchlist.some(
        (w) => w.productId === productId,
      );

      // Persist locally for unauthenticated guests (never shared across users)
      setState((prev) => {
        const next: PersistedState = currentlyWatched
          ? {
              ...prev,
              watchlist: prev.watchlist.filter((w) => w.productId !== productId),
            }
          : {
              ...prev,
              watchlist: [
                {
                  productId,
                  addedAt: new Date().toLocaleDateString("pt-BR"),
                  targetBuyCost: defaultBuyCost,
                  alertDropPct: 5,
                  notes: "",
                },
                ...prev.watchlist,
              ],
            };
        if (!authenticated) saveGuestState(next);
        return next;
      });

      if (!authenticated) return;

      if (currentlyWatched) {
        void fetch(`/api/watchlist/${encodeURIComponent(productId)}`, {
          method: "DELETE",
        }).catch(() => void refreshWorkspace());
      } else {
        void fetch("/api/watchlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId,
            targetBuyCost: defaultBuyCost,
            alertDropPct: 5,
            notes: "",
          }),
        })
          .then(async (res) => {
            if (!res.ok) {
              await refreshWorkspace();
            }
          })
          .catch(() => void refreshWorkspace());
      }
    },
    [state.watchlist, authenticated, refreshWorkspace],
  );

  const updateWatchlistEntry = useCallback(
    (productId: string, patch: Partial<Omit<WatchlistEntry, "productId">>) => {
      setState((prev) => {
        const next: PersistedState = {
          ...prev,
          watchlist: prev.watchlist.map((item) =>
            item.productId === productId ? { ...item, ...patch } : item,
          ),
        };
        if (!authenticated) saveGuestState(next);
        return next;
      });

      if (!authenticated) return;

      void fetch(`/api/watchlist/${encodeURIComponent(productId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      }).catch(() => void refreshWorkspace());
    },
    [authenticated, refreshWorkspace],
  );

  const isWatched = useCallback(
    (productId: string) =>
      state.watchlist.some((item) => item.productId === productId),
    [state.watchlist],
  );

  const saveSimulation = useCallback(
    (sim: Omit<SavedSimulation, "id" | "createdAt">) => {
      const tempId = `sim-temp-${Date.now()}`;
      const now = new Date();
      const createdAt = `${now.toLocaleDateString("pt-BR")} ${now.toLocaleTimeString(
        "pt-BR",
        { hour: "2-digit", minute: "2-digit" },
      )}`;
      const optimisticEntry: SavedSimulation = {
        ...sim,
        id: tempId,
        createdAt,
      };

      setState((prev) => {
        const next: PersistedState = {
          ...prev,
          simulations: [optimisticEntry, ...prev.simulations].slice(0, 50),
        };
        if (!authenticated) saveGuestState(next);
        return next;
      });

      if (!authenticated) return;

      void fetch("/api/simulations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: sim.productId,
          productName: sim.productName,
          input: sim.input,
        }),
      })
        .then(async (res) => {
          if (!res.ok) {
            await refreshWorkspace();
            return;
          }
          const data = (await res.json()) as { simulation: SavedSimulation };
          setState((prev) => ({
            ...prev,
            simulations: prev.simulations.map((item) =>
              item.id === tempId ? data.simulation : item,
            ),
          }));
        })
        .catch(() => void refreshWorkspace());
    },
    [authenticated, refreshWorkspace],
  );

  const deleteSimulation = useCallback(
    (id: string) => {
      setState((prev) => {
        const next: PersistedState = {
          ...prev,
          simulations: prev.simulations.filter((s) => s.id !== id),
        };
        if (!authenticated) saveGuestState(next);
        return next;
      });

      if (!authenticated) return;

      void fetch(`/api/simulations/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }).catch(() => void refreshWorkspace());
    },
    [authenticated, refreshWorkspace],
  );

  const unlockSupplier = useCallback(
    async (supplierId: string): Promise<UnlockSupplierResult> => {
      if (!authenticated) {
        return {
          ok: false,
          requiresAuth: true,
          error: "Faça login para liberar contatos reais de fornecedores.",
        };
      }

      if (state.unlockedSupplierIds.includes(supplierId)) {
        return { ok: true };
      }

      if (state.unlockedSupplierIds.length >= unlockQuota) {
        return {
          ok: false,
          error: "Cota mensal de desbloqueio de contatos atingida.",
        };
      }

      try {
        const res = await fetch(
          `/api/suppliers/${encodeURIComponent(supplierId)}/unlock`,
          { method: "POST" },
        );
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          contact?: UnlockSupplierResult["contact"];
        };

        if (!res.ok) {
          if (res.status !== 401) {
            await refreshWorkspace();
          }
          return {
            ok: false,
            requiresAuth: res.status === 401,
            error: data.error || "Não foi possível liberar o contato.",
          };
        }

        setState((prev) => ({
          ...prev,
          unlockedSupplierIds: prev.unlockedSupplierIds.includes(supplierId)
            ? prev.unlockedSupplierIds
            : [...prev.unlockedSupplierIds, supplierId],
        }));

        return { ok: true, contact: data.contact };
      } catch {
        return {
          ok: false,
          error: "Erro de conexão ao liberar o contato.",
        };
      }
    },
    [state.unlockedSupplierIds, unlockQuota, authenticated, refreshWorkspace],
  );

  const isSupplierUnlocked = useCallback(
    (supplierId: string) => state.unlockedSupplierIds.includes(supplierId),
    [state.unlockedSupplierIds],
  );

  const addSupplierReview = useCallback(
    (supplierId: string, review: Omit<SupplierReview, "id" | "createdAt">) => {
      const tempId = `rev-temp-${Date.now()}`;
      const optimisticEntry: SupplierReview = {
        ...review,
        id: tempId,
        createdAt: new Date().toLocaleDateString("pt-BR"),
      };

      setState((prev) => ({
        ...prev,
        customReviews: {
          ...prev.customReviews,
          [supplierId]: [
            optimisticEntry,
            ...(prev.customReviews[supplierId] ?? []),
          ],
        },
      }));

      void fetch(`/api/suppliers/${encodeURIComponent(supplierId)}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: review.rating,
          qualityScore: review.qualityScore,
          deliveryScore: review.deliveryScore,
          comment: review.comment,
          authorName: review.authorName,
        }),
      })
        .then(async (res) => {
          if (!res.ok) return;
          const data = (await res.json()) as { review: SupplierReview };
          setState((prev) => ({
            ...prev,
            customReviews: {
              ...prev.customReviews,
              [supplierId]: (prev.customReviews[supplierId] ?? []).map((r) =>
                r.id === tempId ? data.review : r,
              ),
            },
          }));
        })
        .catch(() => {
          // Leave optimistic state visible until next reload
        });
    },
    [],
  );

  const setDefaultTax = useCallback(
    (regime: TaxRegime, ratePct: number) => {
      setState((prev) => {
        const next: PersistedState = {
          ...prev,
          defaultTaxRegime: regime,
          defaultTaxRatePct: ratePct,
        };
        if (!authenticated) saveGuestState(next);
        return next;
      });

      if (!authenticated) return;

      void fetch("/api/workspace/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          defaultTaxRegime: regime,
          defaultTaxRatePct: ratePct,
        }),
      }).catch(() => void refreshWorkspace());
    },
    [authenticated, refreshWorkspace],
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      ...state,
      hydrated,
      authenticated,
      user,
      workspace,
      unlockQuota,
      refreshWorkspace,
      logout,
      toggleWatchlist,
      updateWatchlistEntry,
      isWatched,
      saveSimulation,
      deleteSimulation,
      unlockSupplier,
      isSupplierUnlocked,
      addSupplierReview,
      setDefaultTax,
    }),
    [
      state,
      hydrated,
      authenticated,
      user,
      workspace,
      unlockQuota,
      refreshWorkspace,
      logout,
      toggleWatchlist,
      updateWatchlistEntry,
      isWatched,
      saveSimulation,
      deleteSimulation,
      unlockSupplier,
      isSupplierUnlocked,
      addSupplierReview,
      setDefaultTax,
    ],
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return ctx;
}
