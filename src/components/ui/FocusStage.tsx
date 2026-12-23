"use client";

import React, { useEffect } from "react";

interface FocusStageProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  align?: "center" | "left";
  topOffsetClass?: string;
  label?: string;
}

/**
 * Stage the focus: dims and softly blurs competing background surfaces when a
 * focused dialog, drawer, or command surface is active.
 */
export function FocusStage({
  open,
  onClose,
  children,
  align = "center",
  topOffsetClass = "inset-0",
  label = "Painel em destaque",
}: FocusStageProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className={`fixed ${topOffsetClass} z-40 flex ${
        align === "left"
          ? "items-stretch justify-start"
          : "items-center justify-center p-4"
      }`}
    >
      {/* Dimmed & softly blurred stage backdrop */}
      <button
        type="button"
        aria-label="Fechar painel"
        onClick={onClose}
        className="pc-backdrop-in fixed inset-0 bg-slate-950/40 backdrop-blur-[2px] cursor-default"
      />
      <div
        className={`relative z-10 ${
          align === "left" ? "h-full pc-drawer-in" : "w-full max-w-lg pc-origin-menu"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
