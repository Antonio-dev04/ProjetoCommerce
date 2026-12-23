"use client";

import React, { useEffect, useRef, useState } from "react";

interface SquashToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  size?: "sm" | "md";
  id?: string;
  className?: string;
}

/**
 * Toggle squash: the thumb stretches horizontally as it slides across the track,
 * then settles back round with spring physics.
 */
export function SquashToggle({
  checked,
  onChange,
  label,
  size = "md",
  id,
  className = "",
}: SquashToggleProps) {
  const [stretching, setStretching] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleToggle = () => {
    setStretching(true);
    onChange(!checked);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setStretching(false), 170);
  };

  const trackCls = size === "sm" ? "w-9 h-5" : "w-11 h-6";
  const thumbBase = size === "sm" ? "h-3.5 top-[3px]" : "h-4.5 top-[3px]";

  // Stretch horizontally mid-flight, then land round
  const thumbWidth =
    size === "sm"
      ? stretching
        ? "w-5"
        : "w-3.5"
      : stretching
        ? "w-6"
        : "w-4.5";

  const thumbPos =
    size === "sm"
      ? checked
        ? stretching
          ? "left-[13px]"
          : "left-[19px]"
        : "left-[3px]"
      : checked
        ? stretching
          ? "left-[17px]"
          : "left-[23px]"
        : "left-[3px]";

  return (
    <label
      htmlFor={id}
      className={`inline-flex items-center gap-2.5 cursor-pointer select-none ${className}`}
    >
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={handleToggle}
        className={`relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 focus-visible:ring-offset-1 cursor-pointer ${trackCls} ${
          checked ? "bg-emerald-500" : "bg-slate-200 hover:bg-slate-300"
        }`}
      >
        <span
          className={`absolute rounded-full bg-white shadow-sm transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${thumbBase} ${thumbWidth} ${thumbPos}`}
        />
      </button>
      {label && (
        <span className="text-xs font-medium text-slate-700">{label}</span>
      )}
    </label>
  );
}
