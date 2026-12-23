"use client";

import React from "react";

interface SkeletonHandoffProps {
  ready: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Skeleton handoff: instead of a jarring binary swap between skeleton and
 * content, the shimmer sweep itself wipes open the real content.
 */
export function SkeletonHandoff({
  ready,
  skeleton,
  children,
  className = "",
}: SkeletonHandoffProps) {
  if (!ready) {
    return <div className={className}>{skeleton}</div>;
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div className="pc-handoff-reveal">{children}</div>
      {/* Sweeping light glint synchronized with the wipe edge */}
      <span
        aria-hidden="true"
        className="pc-handoff-glint pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-white/65 to-transparent"
      />
    </div>
  );
}

export function SkeletonBlock({ className = "h-4 w-full rounded-lg" }: { className?: string }) {
  return <div className={`pc-skeleton-bar ${className}`} aria-hidden="true" />;
}
