"use client";

import React, { useCallback, useRef, useState } from "react";

interface RubberBandContainerProps {
  children: React.ReactNode;
  className?: string;
  maxPullPx?: number;
}

/**
 * Rubber band past the edge: adds realistic damped elastic resistance when the
 * user scrolls or drags past horizontal edges, then springs cleanly back.
 */
export function RubberBandContainer({
  children,
  className = "",
  maxPullPx = 28,
}: RubberBandContainerProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [pullX, setPullX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; scrollLeft: number } | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  const damp = useCallback(
    (delta: number) => {
      const sign = delta < 0 ? -1 : 1;
      const abs = Math.abs(delta);
      return sign * maxPullPx * (1 - Math.exp(-abs / 90));
    },
    [maxPullPx],
  );

  const scheduleSpringBack = useCallback(() => {
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = window.setTimeout(() => {
      setPullX(0);
    }, 110);
  }, []);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el) return;
    const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
    if (dx === 0) return;

    const atStart = el.scrollLeft <= 0 && dx < 0;
    const atEnd =
      el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 && dx > 0;

    if (atStart || atEnd) {
      setPullX((prev) => damp(prev - dx * 0.45));
      scheduleSpringBack();
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    // Do not hijack link/button clicks
    if ((e.target as HTMLElement).closest("a, button, input, select")) return;
    dragStartRef.current = { x: e.clientX, scrollLeft: el.scrollLeft };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    const start = dragStartRef.current;
    if (!el || !start) return;

    const delta = e.clientX - start.x;
    const targetScroll = start.scrollLeft - delta;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);

    if (targetScroll < 0) {
      el.scrollLeft = 0;
      setPullX(damp(-targetScroll));
    } else if (targetScroll > maxScroll) {
      el.scrollLeft = maxScroll;
      setPullX(damp(maxScroll - targetScroll));
    } else {
      el.scrollLeft = targetScroll;
      if (pullX !== 0) setPullX(0);
    }
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    setIsDragging(false);
    setPullX(0);
  };

  return (
    <div
      ref={scrollerRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className={`overflow-x-auto overscroll-x-contain ${className}`}
    >
      <div
        style={{
          transform: `translate3d(${pullX.toFixed(1)}px, 0, 0)`,
          transition: isDragging
            ? "none"
            : "transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1)",
        }}
        className="will-change-transform"
      >
        {children}
      </div>
    </div>
  );
}
