"use client";

import React, { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { BlurIconSwap } from "./BlurIconSwap";

interface ExpandableSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  shortcutKey?: string;
  defaultExpanded?: boolean;
  className?: string;
}

/**
 * Search expand: starts as a crisp magnifying-glass trigger that smoothly
 * unrolls into a full search field as the icon slides to the leading edge.
 */
export function ExpandableSearch({
  value,
  onChange,
  placeholder = "Buscar...",
  shortcutKey = "K",
  defaultExpanded = false,
  className = "",
}: ExpandableSearchProps) {
  const [expanded, setExpanded] = useState(defaultExpanded || Boolean(value));
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (value && !expanded) setExpanded(true);
  }, [value, expanded]);

  // Global Cmd/Ctrl+K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === shortcutKey.toLowerCase()
      ) {
        e.preventDefault();
        setExpanded(true);
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [shortcutKey]);

  const openSearch = () => {
    setExpanded(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleClearOrCollapse = () => {
    if (value) {
      onChange("");
      inputRef.current?.focus();
    } else if (!defaultExpanded) {
      setExpanded(false);
    }
  };

  return (
    <div
      className={`relative flex items-center rounded-xl border bg-white transition-[width,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        expanded
          ? "w-full border-violet-400 ring-2 ring-violet-500/15 shadow-xs"
          : "w-44 sm:w-52 border-slate-200 hover:border-slate-300 cursor-pointer"
      } ${className}`}
      onClick={!expanded ? openSearch : undefined}
    >
      <button
        type="button"
        onClick={openSearch}
        aria-label="Abrir busca"
        className={`flex items-center justify-center shrink-0 h-10 text-slate-400 transition-all duration-300 cursor-pointer ${
          expanded ? "w-10 text-violet-600" : "w-10 hover:text-stone-700"
        }`}
      >
        <Search className="h-4 w-4" />
      </button>

      <input
        ref={inputRef}
        type="text"
        value={value}
        onFocus={() => setExpanded(true)}
        onBlur={() => {
          if (!value && !defaultExpanded) setExpanded(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            if (value) {
              onChange("");
            } else if (!defaultExpanded) {
              setExpanded(false);
              inputRef.current?.blur();
            }
          }
        }}
        onChange={(e) => onChange(e.target.value)}
        placeholder={expanded ? placeholder : "Buscar..."}
        className="w-full min-w-0 bg-transparent py-2.5 pr-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
      />

      <div className="pr-2.5 shrink-0 flex items-center">
        {value || (expanded && !defaultExpanded) ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClearOrCollapse();
            }}
            aria-label={value ? "Limpar busca" : "Recolher busca"}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <BlurIconSwap
              active={Boolean(value)}
              primaryIcon={<X className="h-3.5 w-3.5" />}
              activeIcon={<X className="h-3.5 w-3.5 text-slate-600" />}
              className="h-3.5 w-3.5"
            />
          </button>
        ) : (
          <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
            ⌘{shortcutKey}
          </kbd>
        )}
      </div>
    </div>
  );
}
