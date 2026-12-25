"use client";

import React, { useEffect, useRef, useState } from "react";

interface ProgressMorphButtonProps {
  idleLabel: string;
  idleIcon?: React.ReactNode;
  progressLabel?: string;
  durationMs?: number;
  onComplete: () => void | boolean | Promise<void | boolean>;
  className?: string;
  disabled?: boolean;
}

/**
 * Button to progress: the action button smoothly morphs in-place into a slim
 * progress bar showing live percentage, then completes into the target state.
 */
export function ProgressMorphButton({
  idleLabel,
  idleIcon,
  progressLabel = "Liberando...",
  durationMs = 560,
  onComplete,
  className = "bg-violet-700 hover:bg-violet-600 text-white",
  disabled = false,
}: ProgressMorphButtonProps) {
  const [phase, setPhase] = useState<"idle" | "progress">("idle");
  const [pct, setPct] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleStart = () => {
    if (disabled || phase === "progress") return;
    setPhase("progress");
    setPct(0);

    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      const raw = Math.min(1, elapsed / durationMs);
      // Smooth ease-out progress feel
      const eased = 1 - Math.pow(1 - raw, 2.2);
      setPct(Math.round(eased * 100));

      if (raw < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        onComplete();
        setPhase("idle");
        setPct(0);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  if (phase === "progress") {
    return (
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={progressLabel}
        className="inline-flex flex-col justify-center min-w-[180px] min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 transition-all duration-200"
      >
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-1">
          <span>{progressLabel}</span>
          <span className="tabular-nums text-violet-700">{pct}%</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-slate-900 transition-[width] duration-75"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={handleStart}
      className={`pc-pressable inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer disabled:opacity-50 ${className}`}
    >
      {idleIcon}
      <span>{idleLabel}</span>
    </button>
  );
}
