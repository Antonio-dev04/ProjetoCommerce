"use client";

import React from "react";

interface BlurIconSwapProps {
  /** Which icon is active: false = primaryIcon, true = activeIcon */
  active: boolean;
  primaryIcon: React.ReactNode;
  activeIcon: React.ReactNode;
  className?: string;
}

/**
 * Crossfade icons with scale + blur so icon swaps feel like a smooth morph
 * instead of a glitchy hard swap.
 */
export function BlurIconSwap({
  active,
  primaryIcon,
  activeIcon,
  className = "h-4 w-4",
}: BlurIconSwapProps) {
  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      aria-hidden="true"
    >
      <span
        className={`absolute inset-0 inline-flex items-center justify-center transition-all duration-200 ease-out will-change-transform ${
          active
            ? "opacity-0 scale-50 blur-[3px] pointer-events-none"
            : "opacity-100 scale-100 blur-0"
        }`}
      >
        {primaryIcon}
      </span>
      <span
        className={`absolute inset-0 inline-flex items-center justify-center transition-all duration-200 ease-out will-change-transform ${
          active
            ? "opacity-100 scale-100 blur-0"
            : "opacity-0 scale-50 blur-[3px] pointer-events-none"
        }`}
      >
        {activeIcon}
      </span>
    </span>
  );
}
