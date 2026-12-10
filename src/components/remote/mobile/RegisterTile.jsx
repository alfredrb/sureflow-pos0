import React from "react";
import { ChevronRight } from "lucide-react";
import { TONE } from "@/lib/remoteMobile";

// One register in the phone grid: its name, one big status word, one supporting line.
// The coloured edge carries the urgency so the grid can be read without reading it.
export default function RegisterTile({ name, tile, onOpen }) {
  const t = TONE[tile.tone];
  const Icon = tile.icon;
  return (
    <button type="button" onClick={onOpen}
      className={`flex min-h-[112px] flex-col rounded-xl border-l-4 ${t.bar} bg-card p-3.5 text-left shadow-sm transition-transform active:scale-[0.97]`}>
      <span className="flex w-full items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-0.5 text-sm font-bold text-foreground">
          <span className="truncate">{name}</span>
          <ChevronRight className="w-4 h-4 flex-shrink-0 text-muted-foreground" />
        </span>
        <Icon className={`w-4 h-4 flex-shrink-0 ${t.text}`} />
      </span>
      <span className="mt-auto pt-3 font-heading text-[22px] font-bold leading-none tracking-tight text-foreground">
        {tile.value}
        {tile.unit && <span className="ml-1 text-sm font-medium tracking-normal">{tile.unit}</span>}
      </span>
      <span className="mt-1.5 line-clamp-2 text-xs leading-snug text-muted-foreground">{tile.sub}</span>
    </button>
  );
}