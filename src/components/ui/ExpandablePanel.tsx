"use client";

import React from "react";

interface ExpandablePanelProps {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Expand the same element: smoothly grows/collapses height in-place via CSS
 * grid-template-rows so the user's eye never loses spatial continuity.
 */
export function ExpandablePanel({
  open,
  children,
  className = "",
}: ExpandablePanelProps) {
  return (
    <div
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 pointer-events-none"
      } ${className}`}
      aria-hidden={!open}
    >
      <div className="overflow-hidden min-h-0">
        <div
          className={`transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open ? "translate-y-0 scale-100" : "-translate-y-1 scale-[0.985]"
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
