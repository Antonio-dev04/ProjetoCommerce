"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";

export interface OriginMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  href?: string;
  external?: boolean;
  tone?: "default" | "danger";
}

interface OriginAwareMenuProps {
  /** Curated per Hick's Law: keep to 3-4 essential actions */
  items: OriginMenuItem[];
  align?: "right" | "left";
  triggerLabel?: string;
  triggerClassName?: string;
}

/**
 * Origin-aware menu: expands and scales directly from the corner of the trigger
 * button (transform-origin anchored to trigger), never popping in from nowhere.
 */
export function OriginAwareMenu({
  items,
  align = "right",
  triggerLabel = "Mais ações",
  triggerClassName = "",
}: OriginAwareMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-flex">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={triggerLabel}
        title={triggerLabel}
        onClick={() => setOpen((o) => !o)}
        className={`pc-pressable inline-flex items-center justify-center h-9 w-9 rounded-xl border text-slate-600 transition-colors cursor-pointer ${
          open
            ? "bg-slate-100 border-slate-300 text-slate-900"
            : "bg-white border-slate-200 hover:bg-slate-50 hover:text-slate-900"
        } ${triggerClassName}`}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {open && (
        <div
          role="menu"
          className={`pc-origin-menu absolute top-full mt-1.5 z-30 min-w-[196px] rounded-xl bg-white border border-slate-200 shadow-lg shadow-slate-900/10 p-1.5 space-y-0.5 ${
            align === "right"
              ? "right-0 origin-top-right"
              : "left-0 origin-top-left"
          }`}
        >
          {items.map((item) => {
            const toneCls =
              item.tone === "danger"
                ? "text-rose-600 hover:bg-rose-50"
                : "text-slate-700 hover:bg-slate-100 hover:text-slate-900";
            const itemCls = `w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${toneCls}`;

            if (item.href && item.external) {
              return (
                <a
                  key={item.id}
                  role="menuitem"
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setOpen(false)}
                  className={itemCls}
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
                  role="menuitem"
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={itemCls}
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
                className={itemCls}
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
