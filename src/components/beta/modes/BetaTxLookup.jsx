import React from "react";
import { Search, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

// Transaction number field on the beta Returns and Exchange screens.
export default function BetaTxLookup({ value, onChange, onLookUp, searching }) {
  return (
    <div className="flex flex-shrink-0 flex-wrap items-center gap-3">
      <div className="relative min-w-[14rem] flex-1">
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={value}
          onChange={e => onChange(e.target.value.toUpperCase())}
          onKeyDown={e => e.key === "Enter" && onLookUp(value)}
          placeholder="Transaction number"
          aria-label="Transaction number from the receipt"
          data-softkeyboard=""
          className="h-14 rounded-full border-2 border-brand pl-12 font-mono text-lg md:text-lg"
        />
      </div>
      <Button
        disabled={searching || !value}
        onClick={() => onLookUp(value)}
        className="h-14 rounded-full bg-brand px-8 text-base text-brand-foreground hover:bg-brand/90"
      >
        {searching && <Loader2 className="h-4 w-4 animate-spin" />} Look up
      </Button>
    </div>
  );
}