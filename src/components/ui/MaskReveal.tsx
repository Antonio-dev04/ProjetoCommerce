"use client";

import React from "react";

interface MaskRevealProps {
  children: React.ReactNode;
  direction?: "up" | "right";
  delayMs?: number;
  className?: string;
}

/**
 * Reveal with masks: uses a clip-path wipe instead of a plain opacity fade
 * to give key sections and hero surfaces a crisp entrance.
 */
export function MaskReveal({
  children,
  direction = "up",
  delayMs = 0,
  className = "",
}: MaskRevealProps) {
  return (
    <div
      className={`${
        direction === "right" ? "pc-mask-reveal-right" : "pc-mask-reveal-up"
      } ${className}`}
      style={delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}
