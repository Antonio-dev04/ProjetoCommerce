"use client";

import React, { useEffect, useRef, useState } from "react";
import { BlurIconSwap } from "./BlurIconSwap";

interface ConfirmPulseButtonProps {
  onConfirm: () => void | boolean | Promise<void | boolean>;
  idleLabel: string;
  confirmedLabel: string;
  idleIcon?: React.ReactNode;
  className?: string;
  confirmedClassName?: string;
  durationMs?: number;
  disabled?: boolean;
  type?: "button" | "submit";
}

function AnimatedCheckIcon({ triggerKey }: { triggerKey: number }) {
  return (
    <svg
      key={triggerKey}
      viewBox="0 0 20 20"
      fill="none"
      className="h-4 w-4 text-white"
      aria-hidden="true"
    >
      <path
        d="M4.5 10.5L8.25 14.25L15.75 6.25"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pc-check-path"
      />
    </svg>
  );
}

/**
 * Pulse to confirm: draws an animated SVG checkmark and emits a soft emerald
 * confirmation ring pulse instead of a dry text swap.
 */
export function ConfirmPulseButton({
  onConfirm,
  idleLabel,
  confirmedLabel,
  idleIcon,
  className = "bg-slate-900 hover:bg-slate-800 text-white",
  confirmedClassName = "bg-emerald-600 hover:bg-emerald-600 text-white",
  durationMs = 2200,
  disabled = false,
  type = "button",
}: ConfirmPulseButtonProps) {
  const [confirmed, setConfirmed] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async () => {
    if (disabled) return;
    const outcome = await onConfirm();
    if (outcome === false) return;
    setConfirmed(true);
    setPulseKey((k) => k + 1);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setConfirmed(false);
    }, durationMs);
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      className={`pc-pressable relative inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${
        confirmed ? `${confirmedClassName} pc-confirm-pulse` : className
      }`}
    >
      {idleIcon ? (
        <BlurIconSwap
          active={confirmed}
          primaryIcon={idleIcon}
          activeIcon={<AnimatedCheckIcon triggerKey={pulseKey} />}
          className="h-4 w-4"
        />
      ) : confirmed ? (
        <AnimatedCheckIcon triggerKey={pulseKey} />
      ) : null}
      <span className="whitespace-nowrap">
        {confirmed ? confirmedLabel : idleLabel}
      </span>
    </button>
  );
}
