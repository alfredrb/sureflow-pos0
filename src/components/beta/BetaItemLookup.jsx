import React, { useMemo, useState } from "react";
import { Search, ShoppingCart, PackageSearch } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import BetaItemTile from "@/components/beta/BetaItemTile";

const has = (value, q) => String(value || "").toLowerCase().includes(q);

// Full-screen item lookup: search, category tabs and one tile per item.
export default function BetaItemLookup({ products, categoryLabels, cart, amountDue, onAdd, onKeyIn, onDone }) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("all");

  const tabs = useMemo(() => ["all", ...new Set(products.map(p => p.category).filter(Boolean))], [products]);
  const q = query.trim().toLowerCase();
  const shown = products.filter(p =>
    (tab === "all" || p.category === tab) && (!q || has(p.name, q) || has(p.sku, q) || has(p.barcode, q))
  );
  const units = cart.reduce((s, i) => s + i.qty, 0);
  const inCart = (sku) => cart.filter(i => i.sku === sku).reduce((s, i) => s + i.qty, 0);

  // Enter rings the item up only on an exact item number or barcode match.
  const onEnter = (e) => {
    if (e.key !== "Enter" || !q) return;
    const exact = products.filter(p => String(p.sku || "").toLowerCase() === q || String(p.barcode || "").toLowerCase() === q);
    if (exact.length === 1) { onAdd(exact[0]); setQuery(""); }
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-shrink-0 flex-wrap items-center gap-3 px-6 pt-5">
        <div className="relative min-w-[14rem] flex-1">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={onEnter}
            placeholder="Tell us what you're looking for..."
            data-softkeyboard=""
            className="h-14 rounded-full border-2 border-brand pl-12 text-lg md:text-lg"
          />
        </div>
        <Button variant="outline" onClick={onKeyIn} className="h-14 rounded-full border-foreground/60 px-6 text-base">Enter item number</Button>
        <Button onClick={onDone} className="h-14 rounded-full bg-brand px-6 text-base text-brand-foreground hover:bg-brand/90">
          <ShoppingCart className="h-5 w-5" /> Back to sale ({units}) ${amountDue.toFixed(2)}
        </Button>
      </div>

      <div className="flex flex-shrink-0 gap-2 overflow-x-auto border-b border-border px-6 pt-4 scrollbar-hide">
        {tabs.map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`whitespace-nowrap border-b-2 px-4 pb-3 text-lg ${tab === t ? "border-brand font-semibold text-foreground" : "border-transparent text-muted-foreground"}`}
          >
            {t === "all" ? "All items" : categoryLabels[t] || t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {shown.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">
            <PackageSearch className="h-10 w-10" />
            <p className="text-lg">No items match{q ? ` "${query.trim()}"` : ""}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {shown.map(p => <BetaItemTile key={p.id || p.sku} product={p} inCart={inCart(p.sku)} onAdd={onAdd} />)}
          </div>
        )}
      </div>
    </div>
  );
}