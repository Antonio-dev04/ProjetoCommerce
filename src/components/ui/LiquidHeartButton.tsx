"use client";

import React, { useId, useState } from "react";

interface LiquidHeartButtonProps {
  active: boolean;
  onToggle: () => void;
  label?: string;
  activeLabel?: string;
  showLabel?: boolean;
  title?: string;
  className?: string;
}

/**
 * Liquid heart: fills from bottom to top like a glass, sloshes horizontally,
 * and settles with a spring bounce — responding instantaneously (< 50ms).
 */
export function LiquidHeartButton({
  active,
  onToggle,
  label = "Monitorar",
  activeLabel = "Na Watchlist",
  showLabel = false,
  title,
  className = "",
}: LiquidHeartButtonProps) {
  const clipId = useId();
  const [popKey, setPopKey] = useState(0);

  const handleClick = () => {
    setPopKey((k) => k + 1);
    onToggle();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      title={title ?? (active ? activeLabel : label)}
      className={`pc-pressable inline-flex items-center justify-center gap-1.5 min-h-[38px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
        showLabel ? "px-3.5 py-2" : "px-2.5 py-2"
      } ${
        active
          ? "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100/70"
          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
      } ${className}`}
    >
      <svg
        key={active ? `on-${popKey}` : "off"}
        viewBox="0 0 24 24"
        className={`h-4 w-4 shrink-0 overflow-visible ${active ? "pc-heart-pop" : ""}`}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <path d="M12 20.6l-1.45-1.32C5.4 14.66 2 11.58 2 7.8 2 4.72 4.42 2.3 7.5 2.3c1.74 0 3.41.81 4.5 2.09C13.09 3.11 14.76 2.3 16.5 2.3 19.58 2.3 22 4.72 22 7.8c0 3.78-3.4 6.86-8.55 11.49L12 20.6z" />
          </clipPath>
        </defs>

        {/* Liquid rising & sloshing wave inside the heart clipPath */}
        <g clipPath={`url(#${clipId})`}>
          <g
            style={{
              transform: active ? "translateY(0px)" : "translateY(22px)",
              transition: "transform 480ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <path
              className={active ? "pc-liquid-wave" : ""}
              d="M-6 4 Q 0 1, 6 4 T 18 4 T 30 4 T 42 4 T 54 4 L 54 26 L -6 26 Z"
              fill="#f43f5e"
            />
          </g>
        </g>

        {/* Heart stroke outline */}
        <path
          d="M12 20.6l-1.45-1.32C5.4 14.66 2 11.58 2 7.8 2 4.72 4.42 2.3 7.5 2.3c1.74 0 3.41.81 4.5 2.09C13.09 3.11 14.76 2.3 16.5 2.3 19.58 2.3 22 4.72 22 7.8c0 3.78-3.4 6.86-8.55 11.49L12 20.6z"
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
