"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  SavedSimulation,
  SupplierReview,
  TaxRegime,
  WatchlistEntry,
} from "@/types/commerce";

const DEFAULT_UNLOCK_QUOTA = 30;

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

interface WorkspaceContextValue extends PersistedState {
  hydrated: boolean;
  authenticated: boolean;
  user: WorkspaceUser | null;
  workspace: WorkspaceMeta | null;
  unlockQuota: number;
  refreshWorkspace: () => Promise<void>;
  toggleWatchlist: (productId: string, defaultBuyCost?: number) => void;
  updateWatchlistEntry: (
    productId: string,
    patch: Partial<Omit<WatchlistEntry, "productId">>,
  ) => void;
  isWatched: (productId: string) => boolean;
  saveSimulation: (sim: Omit<SavedSimulation, "id" | "createdAt">) => void;
  deleteSimulation: (id: string) => void;
  unlockSupplier: (supplierId: string) => boolean;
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
      setState((prev) => ({
        ...prev,
        watchlist: data.watchlist ?? [],
        simulations: data.simulations ?? [],
        unlockedSupplierIds: data.unlockedSupplierIds ?? [],
        defaultTaxRegime: data.defaultTaxRegime ?? "simples",
        defaultTaxRatePct: data.defaultTaxRatePct ?? 6,
      }));
    } catch {
      // Keep current state if network is temporarily unavailable
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  const toggleWatchlist = useCallback(
    (productId: string, defaultBuyCost = 0) => {
      const currentlyWatched = state.watchlist.some(
        (w) => w.productId === productId,
      );

      // Optimistic update for < 100ms feedback
      setState((prev) => {
        if (currentlyWatched) {
          return {
            ...prev,
            watchlist: prev.watchlist.filter((w) => w.productId !== productId),
          };
        }
        const today = new Date().toLocaleDateString("pt-BR");
        return {
          ...prev,
          watchlist: [
            {
              productId,
              addedAt: today,
              targetBuyCost: defaultBuyCost,
              alertDropPct: 5,
              notes: "",
            },
            ...prev.watchlist,
          ],
        };
      });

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
    [state.watchlist, refreshWorkspace],
  );

  const updateWatchlistEntry = useCallback(
    (productId: string, patch: Partial<Omit<WatchlistEntry, "productId">>) => {
      setState((prev) => ({
        ...prev,
        watchlist: prev.watchlist.map((item) =>
          item.productId === productId ? { ...item, ...patch } : item,
        ),
      }));

      void fetch(`/api/watchlist/${encodeURIComponent(productId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      }).catch(() => void refreshWorkspace());
    },
    [refreshWorkspace],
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

      setState((prev) => ({
        ...prev,
        simulations: [optimisticEntry, ...prev.simulations].slice(0, 50),
      }));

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
    [refreshWorkspace],
  );

  const deleteSimulation = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        simulations: prev.simulations.filter((s) => s.id !== id),
      }));

      void fetch(`/api/simulations/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }).catch(() => void refreshWorkspace());
    },
    [refreshWorkspace],
  );

  const unlockSupplier = useCallback(
    (supplierId: string): boolean => {
      if (state.unlockedSupplierIds.includes(supplierId)) {
        return true;
      }
      if (state.unlockedSupplierIds.length >= unlockQuota) {
        return false;
      }

      setState((prev) => ({
        ...prev,
        unlockedSupplierIds: [...prev.unlockedSupplierIds, supplierId],
      }));

      void fetch(`/api/suppliers/${encodeURIComponent(supplierId)}/unlock`, {
        method: "POST",
      })
        .then(async (res) => {
          if (!res.ok) {
            await refreshWorkspace();
          }
        })
        .catch(() => void refreshWorkspace());

      return true;
    },
    [state.unlockedSupplierIds, unlockQuota, refreshWorkspace],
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
      setState((prev) => ({
        ...prev,
        defaultTaxRegime: regime,
        defaultTaxRatePct: ratePct,
      }));

      void fetch("/api/workspace/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          defaultTaxRegime: regime,
          defaultTaxRatePct: ratePct,
        }),
      }).catch(() => void refreshWorkspace());
    },
    [refreshWorkspace],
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
