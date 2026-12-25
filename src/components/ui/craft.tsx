"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { Check, MoreHorizontal, Search, X } from "lucide-react";

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return reduced;
}

/* ============================================================================
   1. BlurCrossfadeIcon — Crossfade icons with scale + blur (never hard-swap)
   ============================================================================ */
export function BlurCrossfadeIcon({
  active,
  idleIcon,
  activeIcon,
  className = "h-4 w-4",
}: {
  active: boolean;
  idleIcon: React.ReactNode;
  activeIcon: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
    >
      <span
        aria-hidden={active}
        className={`absolute inset-0 inline-flex items-center justify-center transition-[opacity,transform,filter] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          active
            ? "opacity-0 scale-75 blur-[3px] pointer-events-none"
            : "opacity-100 scale-100 blur-0"
        }`}
      >
        {idleIcon}
      </span>
      <span
        aria-hidden={!active}
        className={`absolute inset-0 inline-flex items-center justify-center transition-[opacity,transform,filter] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          active
            ? "opacity-100 scale-100 blur-0"
            : "opacity-0 scale-75 blur-[3px] pointer-events-none"
        }`}
      >
        {activeIcon}
      </span>
    </span>
  );
}

/* ============================================================================
   2. PulseConfirmButton — Animated check draw + radial pulse to confirm
   ============================================================================ */
export function PulseConfirmButton({
  confirmed,
  onClick,
  label,
  confirmedLabel = "Salvo!",
  icon,
  className = "",
  disabled = false,
}: {
  confirmed: boolean;
  onClick: () => void;
  label: string;
  confirmedLabel?: string;
  icon?: React.ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`relative inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2.5 rounded-xl text-xs font-semibold transition-[background-color,transform,box-shadow] duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 disabled:opacity-50 ${
        confirmed
          ? "bg-emerald-600 text-white craft-confirm-pulse"
          : "bg-slate-900 hover:bg-slate-800 text-white"
      } ${className}`}
    >
      <BlurCrossfadeIcon
        active={confirmed}
        className="h-4 w-4"
        idleIcon={icon ?? <Check className="h-4 w-4" />}
        activeIcon={
          <svg
            viewBox="0 0 20 20"
            fill="none"
            className="h-4 w-4 text-white"
            aria-hidden="true"
          >
            <path
              key={confirmed ? "drawn" : "idle"}
              d="M4.5 10.5L8.2 14.2L15.5 6.3"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="craft-check-path"
            />
          </svg>
        }
      />
      <span>{confirmed ? confirmedLabel : label}</span>
    </button>
  );
}

/* ============================================================================
   3. ExpandableCardSection — Expand the same element smoothly in place
   ============================================================================ */
export function ExpandableCardSection({
  open,
  children,
  className = "",
}: {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      aria-hidden={!open}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        open
          ? "grid-rows-[1fr] opacity-100"
          : "grid-rows-[0fr] opacity-0 pointer-events-none"
      } ${className}`}
    >
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}

/* ============================================================================
   4. MaskedReveal — Directional clip-path wipe entrance (not just a fade)
   ============================================================================ */
export function MaskedReveal({
  children,
  direction = "up",
  delayMs = 0,
  className = "",
}: {
  children: React.ReactNode;
  direction?: "up" | "right";
  delayMs?: number;
  className?: string;
}) {
  return (
    <div
      className={`${
        direction === "right"
          ? "craft-mask-reveal-right"
          : "craft-mask-reveal-up"
      } ${className}`}
      style={delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}

/* ============================================================================
   5. RubberBandRail — Elastic resistance past horizontal scroll bounds
   ============================================================================ */
export function RubberBandRail({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [overscroll, setOverscroll] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragState = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });
  const wheelTimerRef = useRef<number | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !scrollRef.current) return;
    // Allow interactive controls inside to behave naturally
    const target = e.target as HTMLElement;
    if (target.closest("button, input, select, textarea")) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: scrollRef.current.scrollLeft,
      moved: false,
    };
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!dragState.current.active || !el) return;
    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 5) {
      dragState.current.moved = true;
    }
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const desired = dragState.current.startScrollLeft - dx;

    if (desired < 0) {
      el.scrollLeft = 0;
      if (!reducedMotion) {
        const pull = Math.min(40, Math.pow(-desired, 0.72));
        setOverscroll(pull);
      }
    } else if (desired > maxScroll) {
      el.scrollLeft = maxScroll;
      if (!reducedMotion) {
        const pull = Math.min(40, Math.pow(desired - maxScroll, 0.72));
        setOverscroll(-pull);
      }
    } else {
      el.scrollLeft = desired;
      setOverscroll(0);
    }
  };

  const endDrag = () => {
    if (!dragState.current.active) return;
    dragState.current.active = false;
    setDragging(false);
    setOverscroll(0);
  };

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el || reducedMotion) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
    if (!delta) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const atStart = el.scrollLeft <= 0 && delta < 0;
    const atEnd = el.scrollLeft >= maxScroll - 1 && delta > 0;
    if (atStart || atEnd) {
      setOverscroll((prev) => {
        const next = prev - delta * 0.22;
        return Math.max(-34, Math.min(34, next));
      });
      if (wheelTimerRef.current) window.clearTimeout(wheelTimerRef.current);
      wheelTimerRef.current = window.setTimeout(() => setOverscroll(0), 140);
    }
  };

  return (
    <div
      ref={scrollRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={endDrag}
      onWheel={onWheel}
      onClickCapture={(e) => {
        if (dragState.current.moved) {
          e.preventDefault();
          e.stopPropagation();
          dragState.current.moved = false;
        }
      }}
      className={`overflow-x-auto craft-rail-scroll overscroll-x-contain select-none ${
        dragging ? "cursor-grabbing" : "cursor-grab"
      } ${className}`}
    >
      <div
        style={{
          transform: `translate3d(${overscroll}px, 0, 0)`,
          transition: dragging
            ? "none"
            : "transform 420ms cubic-bezier(0.22, 1.38, 0.36, 1)",
        }}
      >
        {children}
      </div>
    </div>
  );
}

/* ============================================================================
   6. CraftToggle — Toggle squash (knob stretches horizontally while sliding)
   ============================================================================ */
export function CraftToggle({
  checked,
  onChange,
  label,
  size = "md",
  disabled = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  size?: "sm" | "md";
  disabled?: boolean;
}) {
  const [stretching, setStretching] = useState(false);
  const timerRef = useRef<number | null>(null);

  const handleToggle = () => {
    if (disabled) return;
    setStretching(true);
    onChange(!checked);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setStretching(false), 160);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const dims =
    size === "sm"
      ? {
          track: "w-9 h-5",
          knobH: "h-4",
          knobIdleW: "w-4",
          knobStretchW: "w-[22px]",
          translateChecked: stretching ? "translate-x-[10px]" : "translate-x-4",
          translateUnchecked: "translate-x-0",
        }
      : {
          track: "w-11 h-6",
          knobH: "h-5",
          knobIdleW: "w-5",
          knobStretchW: "w-[27px]",
          translateChecked: stretching ? "translate-x-[13px]" : "translate-x-5",
          translateUnchecked: "translate-x-0",
        };

  return (
    <label
      className={`inline-flex items-center gap-2.5 select-none ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={handleToggle}
        onPointerDown={() => !disabled && setStretching(true)}
        onPointerUp={() => setStretching(false)}
        onPointerLeave={() => setStretching(false)}
        className={`relative inline-flex items-center p-0.5 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 ${
          dims.track
        } ${checked ? "bg-violet-700" : "bg-stone-200"}`}
      >
        <span
          className={`block rounded-full bg-white shadow-sm transition-[transform,width] duration-200 ease-[cubic-bezier(0.34,1.35,0.64,1)] ${
            dims.knobH
          } ${stretching ? dims.knobStretchW : dims.knobIdleW} ${
            checked ? dims.translateChecked : dims.translateUnchecked
          }`}
        />
      </button>
      {label && (
        <span className="text-xs font-medium text-slate-700">{label}</span>
      )}
    </label>
  );
}

/* ============================================================================
   7. HoldToConfirmButton — Safe destructive action (fills on hold, drains back)
   ============================================================================ */
export function HoldToConfirmButton({
  onConfirm,
  label = "Segurar p/ remover",
  holdingLabel = "Continue segurando...",
  holdMs = 800,
  icon,
  compact = false,
  title,
  className = "",
}: {
  onConfirm: () => void;
  label?: string;
  holdingLabel?: string;
  holdMs?: number;
  icon?: React.ReactNode;
  compact?: boolean;
  title?: string;
  className?: string;
}) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const progressRef = useRef<number>(0);
  const firedRef = useRef<boolean>(false);

  const stopRaf = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const drain = useCallback(() => {
    stopRaf();
    setHolding(false);
    const drainStart = performance.now();
    const initial = progressRef.current;
    if (initial <= 0) return;

    const step = (now: number) => {
      const elapsed = now - drainStart;
      const next = Math.max(0, initial - (elapsed / 260) * 100);
      progressRef.current = next;
      setProgress(next);
      if (next > 0) {
        rafRef.current = requestAnimationFrame(step);
      }
    };
    rafRef.current = requestAnimationFrame(step);
  }, []);

  const startHold = useCallback(() => {
    stopRaf();
    firedRef.current = false;
    setHolding(true);
    const alreadyPct = progressRef.current;
    startRef.current = performance.now() - (alreadyPct / 100) * holdMs;

    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(100, (elapsed / holdMs) * 100);
      progressRef.current = pct;
      setProgress(pct);

      if (pct >= 100 && !firedRef.current) {
        firedRef.current = true;
        setHolding(false);
        onConfirm();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [holdMs, onConfirm]);

  useEffect(() => stopRaf, []);

  return (
    <button
      type="button"
      title={title ?? label}
      aria-label={title ?? label}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        startHold();
      }}
      onPointerUp={drain}
      onPointerCancel={drain}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          drain();
        }
      }}
      className={`relative overflow-hidden inline-flex items-center justify-center gap-1.5 select-none rounded-xl border border-rose-200 bg-rose-50/60 text-rose-700 font-semibold transition-transform duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 ${
        compact ? "min-h-[34px] px-2.5 py-1.5 text-[11px]" : "min-h-[38px] px-3 py-2 text-xs"
      } ${className}`}
    >
      {/* Filling progress layer */}
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-rose-600 origin-left pointer-events-none"
        style={{
          transform: `scaleX(${progress / 100})`,
        }}
      />
      <span
        className={`relative z-10 inline-flex items-center gap-1.5 transition-colors duration-150 ${
          progress > 45 ? "text-white" : "text-rose-700"
        }`}
      >
        {icon}
        <span>{holding ? holdingLabel : label}</span>
      </span>
    </button>
  );
}

/* ============================================================================
   8. MagneticButton — Leans gently toward cursor with inner label parallax
   ============================================================================ */
export function MagneticButton({
  children,
  href,
  onClick,
  className = "",
  strength = 0.2,
  type = "button",
}: {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
  strength?: number;
  type?: "button" | "submit";
}) {
  const ref = useRef<HTMLElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const reducedMotion = usePrefersReducedMotion();

  const handleMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reducedMotion) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches
    ) {
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);
    const maxShift = 7;
    setOffset({
      x: Math.max(-maxShift, Math.min(maxShift, relX * strength)),
      y: Math.max(-maxShift, Math.min(maxShift, relY * strength)),
    });
  };

  const handleLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  const outerStyle: React.CSSProperties = {
    transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
    transition:
      offset.x === 0 && offset.y === 0
        ? "transform 380ms cubic-bezier(0.22, 1.4, 0.36, 1)"
        : "transform 110ms ease-out",
  };

  const innerStyle: React.CSSProperties = {
    transform: `translate3d(${offset.x * 0.45}px, ${offset.y * 0.45}px, 0)`,
    transition:
      offset.x === 0 && offset.y === 0
        ? "transform 420ms cubic-bezier(0.22, 1.4, 0.36, 1)"
        : "transform 110ms ease-out",
  };

  const content = (
    <span
      className="inline-flex items-center justify-center gap-2 pointer-events-none"
      style={innerStyle}
    >
      {children}
    </span>
  );

  if (href) {
    return (
      <Link
        href={href}
        ref={ref as React.RefObject<HTMLAnchorElement>}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={outerStyle}
        className={`inline-flex items-center justify-center min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400/60 active:scale-[0.98] ${className}`}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      ref={ref as React.RefObject<HTMLButtonElement>}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={outerStyle}
      className={`inline-flex items-center justify-center min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400/60 active:scale-[0.98] ${className}`}
    >
      {content}
    </button>
  );
}

/* ============================================================================
   9. SlidingTabPill — Front edge moves first, trailing edge catches up
   ============================================================================ */
export interface TabPillOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  count?: number;
}

export function SlidingTabPill<T extends string>({
  options,
  value,
  onChange,
  size = "md",
  className = "",
}: {
  options: TabPillOption<T>[];
  value: T;
  onChange: (next: T) => void;
  size?: "sm" | "md";
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });
  const prevRectRef = useRef<{ left: number; width: number } | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const measure = useCallback(
    (animateGlide: boolean) => {
      const btn = buttonRefs.current[value];
      if (!btn) return;
      const targetLeft = btn.offsetLeft;
      const targetWidth = btn.offsetWidth;

      if (!animateGlide || !prevRectRef.current || reducedMotion) {
        prevRectRef.current = { left: targetLeft, width: targetWidth };
        setPill({ left: targetLeft, width: targetWidth, ready: true });
        return;
      }

      const prev = prevRectRef.current;
      // Phase 1: front edge stretches to target while back edge holds slightly
      const stretchLeft = Math.min(prev.left, targetLeft);
      const stretchRight = Math.max(
        prev.left + prev.width,
        targetLeft + targetWidth,
      );
      const stretchWidth = Math.min(
        stretchRight - stretchLeft,
        targetWidth + Math.abs(targetLeft - prev.left) * 0.55,
      );
      const movingRight = targetLeft >= prev.left;
      const phase1Left = movingRight
        ? targetLeft + targetWidth - stretchWidth
        : targetLeft;

      setPill({ left: phase1Left, width: stretchWidth, ready: true });

      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = window.setTimeout(() => {
        prevRectRef.current = { left: targetLeft, width: targetWidth };
        setPill({ left: targetLeft, width: targetWidth, ready: true });
      }, 95);
    },
    [value, reducedMotion],
  );

  useLayoutEffect(() => {
    measure(Boolean(prevRectRef.current));
  }, [measure]);

  useEffect(() => {
    const onResize = () => measure(false);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    };
  }, [measure]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      className={`relative inline-flex items-center rounded-xl bg-slate-200/75 p-1 max-w-full ${className}`}
    >
      {/* Elastic gliding indicator pill */}
      {pill.ready && (
        <span
          aria-hidden="true"
          className="absolute top-1 bottom-1 rounded-lg bg-white shadow-xs pointer-events-none transition-[transform,width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            width: `${pill.width}px`,
            transform: `translate3d(${pill.left - 4}px, 0, 0)`,
            left: "4px",
          }}
        />
      )}

      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              buttonRefs.current[opt.value] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 ${
              size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-xs"
            } ${active ? "text-slate-900" : "text-slate-600 hover:text-slate-900"}`}
          >
            {opt.icon}
            <span>{opt.label}</span>
            {typeof opt.count === "number" && (
              <span
                className={`text-[11px] px-1.5 py-0.2 rounded-full tabular-nums ${
                  active
                    ? "bg-violet-50 text-violet-700"
                    : "bg-slate-300/60 text-slate-600"
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================================
   10. SkeletonHandoff — Shimmer itself reveals the content (no hard swap)
   ============================================================================ */
export function SkeletonHandoff({
  ready,
  skeleton,
  children,
  className = "",
}: {
  ready: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const [showBeam, setShowBeam] = useState(false);
  const wasReadyRef = useRef(ready);

  useEffect(() => {
    if (ready && !wasReadyRef.current) {
      setShowBeam(true);
      const t = window.setTimeout(() => setShowBeam(false), 540);
      wasReadyRef.current = true;
      return () => window.clearTimeout(t);
    }
    wasReadyRef.current = ready;
  }, [ready]);

  if (!ready) {
    return (
      <div className={`relative overflow-hidden ${className}`}>{skeleton}</div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div className="craft-handoff-content">{children}</div>
      {showBeam && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/75 to-transparent craft-handoff-beam"
        />
      )}
    </div>
  );
}

export function SkeletonCardPlaceholder({ rows = 2 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="relative overflow-hidden bg-white rounded-2xl border border-slate-200 p-5 space-y-3 craft-skeleton-shimmer"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="h-5 w-48 rounded-lg bg-slate-200/80" />
            <div className="h-8 w-28 rounded-xl bg-slate-200/80" />
          </div>
          <div className="h-4 w-3/4 rounded-md bg-slate-100" />
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="h-9 rounded-lg bg-slate-100" />
            <div className="h-9 rounded-lg bg-slate-100" />
            <div className="h-9 rounded-lg bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ============================================================================
   11. ActionProgressButton — Button morphs into live progress bar, then finishes
   ============================================================================ */
export function ActionProgressButton({
  idleLabel,
  progressLabel = "Liberando",
  icon,
  onComplete,
  durationMs = 640,
  className = "",
}: {
  idleLabel: string;
  progressLabel?: string;
  icon?: React.ReactNode;
  onComplete: () => void | boolean | Promise<void | boolean>;
  durationMs?: number;
  className?: string;
}) {
  const [phase, setPhase] = useState<"idle" | "progress">("idle");
  const [pct, setPct] = useState(0);
  const rafRef = useRef<number | null>(null);

  const trigger = () => {
    if (phase !== "idle") return;
    setPhase("progress");
    setPct(6);
    const start = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      // Ease out cubic so it feels brisk and responsive
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(6 + eased * 94);
      setPct(next);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        void Promise.resolve(onComplete()).finally(() => {
          setPhase("idle");
          setPct(0);
        });
      }
    };
    rafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (phase === "progress") {
    return (
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={progressLabel}
        className={`inline-flex flex-col justify-center min-w-[180px] min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 transition-all duration-200 ${className}`}
      >
        <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-violet-700 transition-[width] duration-75"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-1 flex items-center justify-between text-[10px] font-semibold text-slate-600 tabular-nums">
          <span>{progressLabel}...</span>
          <span>{pct}%</span>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={trigger}
      className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold transition-[background-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 ${className}`}
    >
      {icon}
      <span>{idleLabel}</span>
    </button>
  );
}

/* ============================================================================
   12. OriginAwareMenu — Grows from the clicked button's exact anchor corner
   ============================================================================ */
export interface OriginMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  href?: string;
  external?: boolean;
  danger?: boolean;
}

export function OriginAwareMenu({
  items,
  align = "right",
  ariaLabel = "Mais ações",
}: {
  items: OriginMenuItem[];
  align?: "right" | "left";
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-flex">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center justify-center h-9 w-9 rounded-xl border text-stone-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 ${
          open
            ? "bg-slate-100 border-slate-300 text-slate-900"
            : "border-slate-200 bg-white hover:bg-slate-50"
        }`}
      >
        <BlurCrossfadeIcon
          active={open}
          className="h-4 w-4"
          idleIcon={<MoreHorizontal className="h-4 w-4" />}
          activeIcon={<X className="h-3.5 w-3.5" />}
        />
      </button>

      {open && (
        <div
          role="menu"
          style={{
            transformOrigin: align === "right" ? "top right" : "top left",
          }}
          className={`absolute top-full mt-1.5 z-40 w-48 rounded-xl bg-white border border-slate-200/90 shadow-lg shadow-slate-900/10 p-1.5 craft-menu-pop ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {items.map((item) => {
            const cls = `w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-left transition-colors ${
              item.danger
                ? "text-rose-600 hover:bg-rose-50"
                : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            }`;

            if (item.href && item.external) {
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className={cls}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </a>
              );
            }

            if (item.href) {
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className={cls}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  item.onClick?.();
                  setOpen(false);
                }}
                className={cls}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   13. ExpandableSearch — Search icon unrolls into full field and slides aside
   ============================================================================ */
export function ExpandableSearch({
  value,
  onChange,
  placeholder = "Buscar...",
  shortcutHint = "⌘K",
  defaultExpanded = false,
  className = "",
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  shortcutHint?: string;
  defaultExpanded?: boolean;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded || value.length > 0);
  const inputRef = useRef<HTMLInputElement>(null);

  const isOpen = expanded || value.length > 0;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setExpanded(true);
        requestAnimationFrame(() => inputRef.current?.focus());
      }
      if (e.key === "Escape" && document.activeElement === inputRef.current) {
        if (value) {
          onChange("");
        } else {
          setExpanded(false);
          inputRef.current?.blur();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [value, onChange]);

  const handleOpen = () => {
    setExpanded(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <div
      className={`relative flex items-center h-10 rounded-xl border transition-[width,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isOpen
          ? "w-full sm:w-[340px] bg-white border-violet-400 ring-2 ring-violet-500/15"
          : "w-10 bg-white border-stone-200 hover:border-violet-300 hover:bg-stone-50 cursor-pointer"
      } ${className}`}
      onClick={!isOpen ? handleOpen : undefined}
    >
      <button
        type="button"
        aria-label="Abrir busca"
        onClick={(e) => {
          e.stopPropagation();
          handleOpen();
        }}
        className={`inline-flex items-center justify-center h-10 w-10 shrink-0 text-slate-500 transition-colors ${
          isOpen ? "text-violet-700" : "hover:text-stone-800"
        }`}
      >
        <Search className="h-4 w-4" />
      </button>

      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          if (!value && !defaultExpanded) setExpanded(false);
        }}
        placeholder={placeholder}
        tabIndex={isOpen ? 0 : -1}
        className={`bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition-[width,opacity] duration-200 ${
          isOpen ? "w-full opacity-100 pr-2" : "w-0 opacity-0 pointer-events-none"
        }`}
      />

      {isOpen && (
        <div className="pr-2.5 flex items-center shrink-0">
          {value ? (
            <button
              type="button"
              aria-label="Limpar busca"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange("");
                inputRef.current?.focus();
              }}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-500">
              {shortcutHint}
            </kbd>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   14. VelocityTiltSlider — Floating bubble swings with drag velocity
   ============================================================================ */
export function VelocityTiltSlider({
  value,
  min,
  max,
  step = 1,
  onChange,
  formatValue = (v) => `${v}%`,
  label,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
  formatValue?: (val: number) => string;
  label?: string;
}) {
  const [dragging, setDragging] = useState(false);
  const [tilt, setTilt] = useState(0);
  const lastSampleRef = useRef<{ val: number; time: number } | null>(null);
  const decayTimerRef = useRef<number | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;

  const handleChange = (nextVal: number) => {
    const now = performance.now();
    if (lastSampleRef.current && !reducedMotion) {
      const dt = Math.max(8, now - lastSampleRef.current.time);
      const dv = nextVal - lastSampleRef.current.val;
      // Positive velocity (dragging right) tilts bubble trailing-back slightly
      const velocity = (dv / (max - min)) * (1000 / dt);
      const nextTilt = Math.max(-20, Math.min(20, -velocity * 8.5));
      setTilt(nextTilt);
    }
    lastSampleRef.current = { val: nextVal, time: now };
    onChange(nextVal);

    if (decayTimerRef.current) window.clearTimeout(decayTimerRef.current);
    decayTimerRef.current = window.setTimeout(() => {
      setTilt(0);
    }, 110);
  };

  useEffect(() => {
    return () => {
      if (decayTimerRef.current) window.clearTimeout(decayTimerRef.current);
    };
  }, []);

  return (
    <div className="space-y-2">
      {label && (
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700">{label}</span>
          <span className="font-bold text-violet-700 tabular-nums">
            {formatValue(value)}
          </span>
        </div>
      )}

      <div className="relative pt-8 pb-1">
        {/* Velocity-tilting value bubble */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 -translate-x-1/2"
          style={{ left: `calc(${pct}% + ${9 - pct * 0.18}px)` }}
        >
          <div
            className={`px-2 py-0.5 rounded-lg text-[11px] font-bold tabular-nums shadow-sm transition-[transform,background-color] ${
              dragging
                ? "bg-slate-900 text-white scale-110 duration-75"
                : "bg-violet-700 text-white scale-100 duration-300"
            }`}
            style={{
              transformOrigin: "bottom center",
              transform: `rotate(${tilt.toFixed(1)}deg) ${
                dragging ? "scale(1.08)" : "scale(1)"
              }`,
              transition:
                tilt === 0
                  ? "transform 340ms cubic-bezier(0.34, 1.56, 0.64, 1), background-color 150ms"
                  : "transform 70ms linear, background-color 150ms",
            }}
          >
            {formatValue(value)}
            <span
              className={`block w-2 h-2 rotate-45 mx-auto -mb-1.5 -mt-0.5 ${
                dragging ? "bg-stone-900" : "bg-violet-700"
              }`}
            />
          </div>
        </div>

        {/* Track + native range for full accessibility */}
        <div className="relative flex items-center">
          <div className="pointer-events-none absolute inset-x-0 h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full bg-violet-700 rounded-full"
              style={{ width: `${pct}%` }}
            />
          </div>
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            aria-label={label}
            onPointerDown={() => setDragging(true)}
            onPointerUp={() => {
              setDragging(false);
              setTilt(0);
            }}
            onBlur={() => {
              setDragging(false);
              setTilt(0);
            }}
            onChange={(e) => handleChange(Number(e.target.value))}
            className="craft-range relative z-10 w-full h-5"
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   15. LiquidHeartButton — Fills like liquid in a glass, sloshes, then settles
   ============================================================================ */
export function LiquidHeartButton({
  active,
  onToggle,
  label = "Monitorar",
  activeLabel = "Na Watchlist",
  showLabel = false,
  title,
  className = "",
}: {
  active: boolean;
  onToggle: () => void;
  label?: string;
  activeLabel?: string;
  showLabel?: boolean;
  title?: string;
  className?: string;
}) {
  const clipId = useId();
  const [animating, setAnimating] = useState(false);
  const timerRef = useRef<number | null>(null);

  const handleClick = () => {
    const next = !active;
    onToggle();
    if (next) {
      setAnimating(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setAnimating(false), 850);
    } else {
      setAnimating(false);
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const heartPath =
    "M12 20.4c-.3 0-.6-.1-.8-.3C7.1 16.5 3.5 13.3 3.5 9.1 3.5 6.3 5.7 4 8.4 4c1.6 0 3 .8 3.6 2 .6-1.2 2-2 3.6-2 2.7 0 4.9 2.3 4.9 5.1 0 4.2-3.6 7.4-7.7 11-.2.2-.5.3-.8.3z";

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      title={title ?? (active ? activeLabel : label)}
      className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] rounded-xl border text-xs font-semibold transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/35 ${
        showLabel ? "px-4 py-2" : "px-3 py-2"
      } ${
        active
          ? "bg-rose-50 border-rose-200 text-rose-700"
          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
      } ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className={`h-4 w-4 overflow-visible ${animating ? "craft-heart-pop" : ""}`}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <path d={heartPath} />
          </clipPath>
        </defs>

        {/* Liquid fill clipped to heart silhouette */}
        <g clipPath={`url(#${clipId})`}>
          <g
            style={{
              transform: active ? "translateY(0px)" : "translateY(22px)",
              transition: "transform 460ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <path
              d="M-6 5 Q 0 2, 6 5 T 18 5 T 30 5 T 42 5 L 42 26 L -6 26 Z"
              fill="#f43f5e"
              className={animating ? "craft-liquid-wave" : ""}
            />
          </g>
        </g>

        {/* Heart outline */}
        <path
          d={heartPath}
          fill="none"
          stroke={active ? "#e11d48" : "currentColor"}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-colors duration-200"
        />
      </svg>

      {showLabel && <span>{active ? activeLabel : label}</span>}
    </button>
  );
}
