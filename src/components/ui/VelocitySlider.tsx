"use client";

import React, { useEffect, useRef, useState } from "react";

interface VelocitySliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
  ariaLabel: string;
  className?: string;
}

/**
 * Velocity tilt: floating value bubble tilts proportionally to drag speed and
 * direction, then springs smoothly back upright when movement slows or stops.
 */
export function VelocitySlider({
  value,
  min,
  max,
  step = 1,
  suffix = "%",
  onChange,
  ariaLabel,
  className = "",
}: VelocitySliderProps) {
  const [dragging, setDragging] = useState(false);
  const [tiltDeg, setTiltDeg] = useState(0);
  const lastXRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const settleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    };
  }, []);

  const pct =
    max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;

  const scheduleSettle = () => {
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(() => {
      setTiltDeg(0);
    }, 95);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLInputElement>) => {
    if (!dragging) return;
    const now = performance.now();
    if (lastXRef.current !== null) {
      const dt = Math.max(8, now - lastTimeRef.current);
      const vx = (e.clientX - lastXRef.current) / dt; // px per ms
      // Dragging right tilts bubble backward (negative top-left lag) or swings naturally
      const rawAngle = Math.max(-22, Math.min(22, -vx * 24));
      setTiltDeg(rawAngle);
      scheduleSettle();
    }
    lastXRef.current = e.clientX;
    lastTimeRef.current = now;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLInputElement>) => {
    setDragging(true);
    lastXRef.current = e.clientX;
    lastTimeRef.current = performance.now();
  };

  const handlePointerEnd = () => {
    setDragging(false);
    lastXRef.current = null;
    setTiltDeg(0);
  };

  return (
    <div className={`relative pt-8 pb-1 select-none ${className}`}>
      {/* Velocity-tilting value bubble */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 -translate-x-1/2"
        style={{
          left: `calc(${pct}% + ${(0.5 - pct / 100) * 18}px)`,
        }}
      >
        <div
          className={`relative px-2 py-0.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold tabular-nums shadow-md shadow-slate-900/15 transition-transform ${
            dragging
              ? "duration-75 ease-out scale-105"
              : "duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] scale-100"
          }`}
          style={{
            transformOrigin: "50% 100%",
            transform: `rotate(${tiltDeg.toFixed(1)}deg)`,
          }}
        >
          {value}
          {suffix}
          <span className="absolute left-1/2 -bottom-1 -translate-x-1/2 h-2 w-2 rotate-45 bg-slate-900" />
        </div>
      </div>

      {/* Track visual */}
      <div className="relative h-5 flex items-center">
        <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-violet-700 transition-[width] duration-75"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Custom thumb synced to range */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute h-4.5 w-4.5 -translate-x-1/2 rounded-full bg-yellow-400 border-2 border-violet-800 shadow-sm transition-transform duration-150 ${
            dragging ? "scale-115 ring-4 ring-violet-500/20" : "scale-100"
          }`}
          style={{
            left: `calc(${pct}% + ${(0.5 - pct / 100) * 18}px)`,
          }}
        />

        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={ariaLabel}
          onChange={(e) => onChange(Number(e.target.value))}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
    </div>
  );
}
