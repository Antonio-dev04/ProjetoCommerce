"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Bookmark,
  Calculator,
  Compass,
  Factory,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Shield,
  Sparkles,
  X,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { BlurIconSwap, FocusStage } from "@/components/ui";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: "watchlist";
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Visão Geral", icon: LayoutDashboard },
  { href: "/radar", label: "Radar em Alta", icon: Compass },
  { href: "/fornecedores", label: "Fornecedores", icon: Factory },
  { href: "/calculadora", label: "Calculadora", icon: Calculator },
  {
    href: "/salvos",
    label: "Salvos",
    icon: Bookmark,
    badgeKey: "watchlist",
  },
  { href: "/planos", label: "Planos", icon: Sparkles },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const {
    watchlist,
    simulations,
    unlockedSupplierIds,
    unlockQuota,
    authenticated,
    user,
    workspace,
    logout,
  } = useWorkspace();

  const [alerts, setAlerts] = useState<
    Array<{
      id: string;
      productId: string;
      title: string;
      message: string;
      read: boolean;
      createdAt: string;
    }>
  >([]);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [alertsOpen, setAlertsOpen] = useState(false);

  useEffect(() => {
    if (!authenticated) {
      setAlerts([]);
      setUnreadAlerts(0);
      return;
    }
    let active = true;
    fetch("/api/alerts", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            items?: typeof alerts;
            unreadCount?: number;
          } | null,
        ) => {
          if (!active || !data) return;
          setAlerts(data.items ?? []);
          setUnreadAlerts(data.unreadCount ?? 0);
        },
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authenticated, pathname]);

  const markAllAlertsRead = async () => {
    const res = await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
      setUnreadAlerts(0);
    }
  };

  const savedCount = watchlist.length + simulations.length;
  const isAdmin = authenticated && user?.role === "admin";
  const navItems: NavItem[] = isAdmin
    ? [...NAV_ITEMS, { href: "/admin", label: "Admin", icon: Shield }]
    : NAV_ITEMS;
  const quotaPct = Math.min(
    100,
    Math.round((unlockedSupplierIds.length / unlockQuota) * 100),
  );

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f8f7f4] text-stone-900">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-[#1e1136] text-white border-b border-violet-900/60">
        <Link href="/" className="flex items-center gap-2.5">
          <img
            src="/brand/logo-inline-monogram.svg"
            alt="P·COMMERCE"
            width={32}
            height={32}
            className="h-8 w-8 rounded-lg ring-1 ring-yellow-400/30 shadow-sm shrink-0"
          />
          <span className="font-display text-lg tracking-wider text-yellow-300 leading-none">
            P·COMMERCE
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="pc-pressable inline-flex h-10 w-10 items-center justify-center rounded-xl text-violet-100 hover:bg-white/10 cursor-pointer"
          aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
          aria-expanded={mobileOpen}
        >
          <BlurIconSwap
            active={mobileOpen}
            primaryIcon={<Menu className="h-5 w-5" />}
            activeIcon={<X className="h-5 w-5" />}
            className="h-5 w-5"
          />
        </button>
      </header>

      {/* Mobile Drawer with FocusStage (dims & blurs background) */}
      <div className="lg:hidden">
        <FocusStage
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          align="left"
          topOffsetClass="inset-x-0 bottom-0 top-14"
          label="Menu de navegação"
        >
          <nav className="w-72 h-full bg-[#1e1136] text-violet-100 border-r border-violet-900/60 p-4 flex flex-col justify-between shadow-2xl">
            <div className="space-y-1.5">
              <div className="px-3 pt-1 pb-2 font-display text-xs tracking-widest text-yellow-400/90">
                MENU
              </div>
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between px-3 py-2.5 min-h-[42px] rounded-xl text-sm font-medium transition-colors duration-75 ${
                      active
                        ? "bg-yellow-400 text-[#1e1136] font-semibold"
                        : "text-violet-100/80 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {item.badgeKey === "watchlist" && savedCount > 0 && (
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full tabular-nums font-semibold ${
                          active
                            ? "bg-[#1e1136]/15 text-[#1e1136]"
                            : "bg-white/15 text-yellow-300"
                        }`}
                      >
                        {savedCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>

            <div className="space-y-2">
              {authenticated && user ? (
                <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {user.name}
                    </div>
                    <div className="text-[11px] text-violet-300/80 truncate">
                      {workspace?.name ?? user.email}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void logout();
                      setMobileOpen(false);
                    }}
                    className="pc-pressable inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-violet-100 cursor-pointer"
                    aria-label="Sair da conta"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="pc-pressable w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-[#1e1136] text-xs font-bold"
                >
                  <LogIn className="h-4 w-4" />
                  Entrar / Criar conta
                </Link>
              )}
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="pc-pressable w-full min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
              >
                Fechar menu
              </button>
            </div>
          </nav>
        </FocusStage>
      </div>

      {/* Desktop Sidebar — Deep Purple anchor with Yellow highlights & Monoton display brand */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#1e1136] text-violet-100 border-r border-violet-950">
        <div className="flex items-center px-5 h-20 border-b border-white/10">
          <Link href="/" className="flex items-center gap-3 group">
            <img
              src="/brand/logo-inline-monogram.svg"
              alt="P·COMMERCE"
              width={40}
              height={40}
              className="h-10 w-10 rounded-xl ring-1 ring-yellow-400/30 shadow-sm transition-transform duration-150 group-hover:scale-105 shrink-0"
            />
            <div className="leading-none">
              <div className="font-display text-lg text-yellow-300 tracking-wider">
                P·COMMERCE
              </div>
              <div className="text-[11px] text-violet-300/80 mt-1 font-medium">
                Radar & Sourcing
              </div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto">
          <div className="px-3 pt-2 pb-2 font-display text-[11px] tracking-[0.14em] text-yellow-400/85">
            NAVEGAR
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 min-h-[42px] rounded-xl text-sm font-medium transition-colors duration-75 ${
                  active
                    ? "bg-yellow-400 text-[#1e1136] font-semibold shadow-sm"
                    : "text-violet-100/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.badgeKey === "watchlist" && savedCount > 0 && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full tabular-nums font-semibold ${
                      active
                        ? "bg-[#1e1136]/15 text-[#1e1136]"
                        : "bg-white/15 text-yellow-300"
                    }`}
                  >
                    {savedCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Account & Plan / Quota Footer */}
        <div className="p-4 border-t border-white/10 space-y-2.5">
          {authenticated && user ? (
            <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {user.name}
                  </div>
                  <div className="text-[11px] text-violet-300/80 truncate">
                    {workspace?.name ?? user.email}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAlertsOpen((o) => !o)}
                    title="Alertas da Watchlist"
                    className="pc-pressable relative inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-violet-100 cursor-pointer"
                    aria-label="Alertas da Watchlist"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    {unreadAlerts > 0 && (
                      <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-yellow-400 text-[#1e1136] text-[10px] font-bold flex items-center justify-center tabular-nums">
                        {unreadAlerts}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    title="Sair da conta"
                    className="pc-pressable inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-violet-100 cursor-pointer"
                    aria-label="Sair da conta"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {alertsOpen && (
                <div className="rounded-lg bg-[#140b24] border border-white/15 p-2.5 space-y-2 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-yellow-300">
                      Alertas ({unreadAlerts} novos)
                    </span>
                    {unreadAlerts > 0 && (
                      <button
                        type="button"
                        onClick={() => void markAllAlertsRead()}
                        className="text-violet-200 hover:text-white underline cursor-pointer"
                      >
                        Marcar lidos
                      </button>
                    )}
                  </div>
                  {alerts.length === 0 ? (
                    <p className="text-violet-300/70">
                      Nenhum alerta recente na Watchlist.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {alerts.slice(0, 5).map((a) => (
                        <Link
                          key={a.id}
                          href={`/radar/${a.productId}`}
                          onClick={() => setAlertsOpen(false)}
                          className={`block rounded-md p-1.5 transition-colors ${
                            a.read
                              ? "bg-white/5 text-violet-200/80"
                              : "bg-violet-600/30 text-white"
                          }`}
                        >
                          <div className="font-semibold truncate">{a.title}</div>
                          <div className="text-[10px] text-violet-200/70 line-clamp-2">
                            {a.message}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <div className="flex items-center justify-between text-[11px] font-medium text-violet-100 pt-1 border-t border-white/10">
                <span className="capitalize">{workspace?.plan ?? "starter"}</span>
                <span className="text-yellow-300 font-bold tabular-nums">
                  {unlockedSupplierIds.length}/{unlockQuota}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-yellow-400 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-violet-300/75">
                <span>Desbloqueios no mês</span>
                {workspace?.plan !== "scale" && (
                  <Link
                    href="/planos"
                    className="text-yellow-300 font-semibold hover:underline"
                  >
                    Upgrade →
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-violet-200/90">
                <span>Modo local</span>
                <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  Visitante
                </span>
              </div>
              <Link
                href="/login"
                className="pc-pressable w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-[#1e1136] text-xs font-bold"
              >
                <LogIn className="h-3.5 w-3.5" />
                Entrar / Criar conta
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
