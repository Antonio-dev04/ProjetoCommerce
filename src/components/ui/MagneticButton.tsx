"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";

interface MagneticBaseProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

type MagneticButtonProps = MagneticBaseProps &
  (
    | { href: string; onClick?: () => void; type?: never }
    | { href?: never; onClick?: () => void; type?: "button" | "submit" }
  );

/**
 * Magnetic button: outer button subtly leans toward the cursor while the inner
 * label translates slightly further for layered parallax depth.
 */
export function MagneticButton({
  children,
  className = "",
  strength = 1,
  href,
  onClick,
  type = "button",
}: MagneticButtonProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0, active: false });

  const handleMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    setOffset({
      x: Math.max(-1, Math.min(1, relX)) * 6 * strength,
      y: Math.max(-1, Math.min(1, relY)) * 4.5 * strength,
      active: true,
    });
  };

  const handleLeave = () => {
    setOffset({ x: 0, y: 0, active: false });
  };

  const outerStyle: React.CSSProperties = {
    transform: `translate3d(${offset.x.toFixed(2)}px, ${offset.y.toFixed(2)}px, 0)`,
    transition: offset.active
      ? "transform 110ms cubic-bezier(0.2, 0.8, 0.2, 1)"
      : "transform 360ms cubic-bezier(0.34, 1.56, 0.64, 1)",
  };

  // Label leans further than the container
  const innerStyle: React.CSSProperties = {
    transform: `translate3d(${(offset.x * 0.48).toFixed(2)}px, ${(offset.y * 0.48).toFixed(2)}px, 0)`,
    transition: offset.active
      ? "transform 110ms cubic-bezier(0.2, 0.8, 0.2, 1)"
      : "transform 380ms cubic-bezier(0.34, 1.56, 0.64, 1)",
  };

  const sharedClasses = `pc-pressable inline-flex items-center justify-center min-h-[42px] will-change-transform ${className}`;

  if (href) {
    return (
      <Link
        href={href}
        ref={ref as React.RefObject<HTMLAnchorElement>}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        onClick={onClick}
        style={outerStyle}
        className={sharedClasses}
      >
        <span
          style={innerStyle}
          className="inline-flex items-center gap-2 will-change-transform"
        >
          {children}
        </span>
      </Link>
    );
  }

  return (
    <button
      type={type}
      ref={ref as React.RefObject<HTMLButtonElement>}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onClick={onClick}
      style={outerStyle}
      className={`${sharedClasses} cursor-pointer`}
    >
      <span
        style={innerStyle}
        className="inline-flex items-center gap-2 will-change-transform"
      >
        {children}
      </span>
    </button>
  );
}
