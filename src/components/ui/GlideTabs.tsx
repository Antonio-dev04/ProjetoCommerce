"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

export interface GlideTabOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  badge?: number | string;
}

interface GlideTabsProps<T extends string> {
  options: GlideTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  size?: "sm" | "md";
  fullWidth?: boolean;
  className?: string;
}

/**
 * Tab pill glide: the active pill's leading edge accelerates first toward the
 * target tab while the trailing edge catches up right after for an elastic glide.
 */
export function GlideTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel = "Opções",
  size = "md",
  fullWidth = false,
  className = "",
}: GlideTabsProps<T>) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const prevIndexRef = useRef<number>(
    Math.max(
      0,
      options.findIndex((o) => o.value === value),
    ),
  );

  const [pill, setPill] = useState<{
    left: number;
    right: number;
    ready: boolean;
    direction: "right" | "left" | "none";
  }>({ left: 0, right: 0, ready: false, direction: "none" });

  const measure = (dir: "right" | "left" | "none") => {
    const track = trackRef.current;
    const activeBtn = btnRefs.current[value];
    if (!track || !activeBtn) return;

    const left = activeBtn.offsetLeft;
    const right = Math.max(
      0,
      track.clientWidth - (activeBtn.offsetLeft + activeBtn.offsetWidth),
    );
    setPill({ left, right, ready: true, direction: dir });
  };

  useLayoutEffect(() => {
    const nextIndex = options.findIndex((o) => o.value === value);
    const prevIndex = prevIndexRef.current;
    const dir =
      nextIndex > prevIndex
        ? "right"
        : nextIndex < prevIndex
          ? "left"
          : "none";
    prevIndexRef.current = nextIndex;
    measure(dir);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, options.length]);

  useEffect(() => {
    const handleResize = () => measure("none");
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // Asymmetric left/right transition creates leading-edge stretch + trailing catch-up
  const pillTransition = !pill.ready
    ? "none"
    : pill.direction === "right"
      ? "right 210ms cubic-bezier(0.22, 1, 0.36, 1), left 330ms cubic-bezier(0.42, 0, 0.2, 1) 35ms"
      : pill.direction === "left"
        ? "left 210ms cubic-bezier(0.22, 1, 0.36, 1), right 330ms cubic-bezier(0.42, 0, 0.2, 1) 35ms"
        : "left 240ms cubic-bezier(0.22, 1, 0.36, 1), right 240ms cubic-bezier(0.22, 1, 0.36, 1)";

  const paddingCls = size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-xs";

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative inline-flex items-center rounded-xl bg-slate-200/75 p-1 select-none ${
        fullWidth ? "w-full" : ""
      } ${className}`}
    >
      {/* Elastic gliding pill */}
      {pill.ready && (
        <span
          aria-hidden="true"
          className="absolute inset-y-1 rounded-lg bg-white shadow-xs pointer-events-none"
          style={{
            left: `${pill.left}px`,
            right: `${pill.right}px`,
            transition: pillTransition,
          }}
        />
      )}

      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              btnRefs.current[opt.value] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap ${paddingCls} ${
              fullWidth ? "flex-1" : ""
            } ${
              active ? "text-slate-900" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
            {opt.badge !== undefined && (
              <span
                className={`text-[11px] px-1.5 py-0.5 rounded-full tabular-nums transition-colors ${
                  active
                    ? "bg-violet-50 text-violet-700"
                    : "bg-slate-300/60 text-slate-600"
                }`}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
