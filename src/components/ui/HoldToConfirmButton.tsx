"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

interface HoldToConfirmButtonProps {
  onConfirm: () => void;
  label?: string;
  holdingLabel?: string;
  icon?: React.ReactNode;
  holdDurationMs?: number;
  className?: string;
  title?: string;
}

/**
 * Hold to confirm: fills progressively while pressed; releasing early smoothly
 * drains the fill back so accidental clicks never trigger destructive actions.
 */
export function HoldToConfirmButton({
  onConfirm,
  label = "Segure p/ excluir",
  holdingLabel = "Segurando...",
  icon,
  holdDurationMs = 750,
  className = "",
  title,
}: HoldToConfirmButtonProps) {
  const [progress, setProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const progressRef = useRef(0);
  const lastTimeRef = useRef<number | null>(null);
  const holdingRef = useRef(false);
  const completedRef = useRef(false);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastTimeRef.current = null;
  }, []);

  useEffect(() => stopLoop, [stopLoop]);

  const step = useCallback(
    (now: number) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = Math.min(50, now - lastTimeRef.current);
      lastTimeRef.current = now;

      if (holdingRef.current) {
        progressRef.current = Math.min(
          1,
          progressRef.current + dt / holdDurationMs,
        );
        setProgress(progressRef.current);

        if (progressRef.current >= 1 && !completedRef.current) {
          completedRef.current = true;
          holdingRef.current = false;
          setIsHolding(false);
          stopLoop();
          onConfirm();
          return;
        }
        rafRef.current = requestAnimationFrame(step);
      } else {
        // Drain back faster than fill when released early
        progressRef.current = Math.max(
          0,
          progressRef.current - dt / (holdDurationMs * 0.42),
        );
        setProgress(progressRef.current);
        if (progressRef.current > 0) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          stopLoop();
        }
      }
    },
    [holdDurationMs, onConfirm, stopLoop],
  );

  const startHold = () => {
    completedRef.current = false;
    holdingRef.current = true;
    setIsHolding(true);
    lastTimeRef.current = null;
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(step);
    }
  };

  const cancelHold = () => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setIsHolding(false);
    lastTimeRef.current = null;
    if (rafRef.current === null && progressRef.current > 0) {
      rafRef.current = requestAnimationFrame(step);
    }
  };

  return (
    <button
      type="button"
      title={title ?? label}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        startHold();
      }}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onPointerLeave={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          cancelHold();
        }
      }}
      onBlur={cancelHold}
      className={`relative overflow-hidden select-none inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer touch-none ${
        isHolding
          ? "border-rose-400 bg-rose-50 text-rose-700 scale-[0.985]"
          : "border-rose-200/80 bg-rose-50/50 text-rose-700 hover:bg-rose-50 hover:border-rose-300"
      } ${className}`}
    >
      {/* Left-to-right progress fill */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-rose-500/90 pointer-events-none"
        style={{
          width: `${Math.round(progress * 100)}%`,
        }}
      />
      <span
        className={`relative z-10 inline-flex items-center gap-1.5 transition-colors duration-100 ${
          progress > 0.45 ? "text-white" : "text-rose-700"
        }`}
      >
        {icon}
        <span>{isHolding ? holdingLabel : label}</span>
      </span>
    </button>
  );
}
