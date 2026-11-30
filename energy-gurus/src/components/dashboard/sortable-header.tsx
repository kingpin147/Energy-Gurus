"use client";

import React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

export type SortDirection = "asc" | "desc";

interface SortableHeaderProps<K extends string> {
  label: string;
  sortKey: K;
  activeSortKey: K | null;
  sortDir: SortDirection;
  onSort: (key: K) => void;
  align?: "left" | "right";
  className?: string;
}

/**
 * Clickable table column header with accented sort direction indicator.
 */
export function SortableHeader<K extends string>({
  label,
  sortKey,
  activeSortKey,
  sortDir,
  onSort,
  align = "left",
  className = "",
}: SortableHeaderProps<K>) {
  const isActive = activeSortKey === sortKey;

  return (
    <th className={`${align === "right" ? "text-right" : "text-left"} ${className}`}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1.5 uppercase tracking-wider font-bold text-[11px] font-ibm-plex-mono transition-colors cursor-pointer select-none ${
          align === "right" ? "flex-row-reverse" : ""
        } ${
          isActive
            ? "text-navy-deep"
            : "text-slate-500 hover:text-navy-deep"
        }`}
      >
        <span>{label}</span>
        {isActive ? (
          sortDir === "asc" ? (
            <ArrowUp className="w-3.5 h-3.5 text-amber-deep shrink-0" />
          ) : (
            <ArrowDown className="w-3.5 h-3.5 text-amber-deep shrink-0" />
          )
        ) : (
          <ArrowUpDown className="w-3.5 h-3.5 text-navy-deep/45 shrink-0" />
        )}
      </button>
    </th>
  );
}
