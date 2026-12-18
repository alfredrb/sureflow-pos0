import React from "react";

// Underlined tab strip across the top of a beta screen.
export default function BetaTabs({ tabs, value, onSelect }) {
  return (
    <div className="flex flex-shrink-0 gap-2 overflow-x-auto border-b border-border px-6 pt-4 scrollbar-hide">
      {tabs.map(t => (
        <button
          key={t.id}
          type="button"
          onClick={() => onSelect(t.id)}
          className={`whitespace-nowrap border-b-2 px-4 pb-3 text-lg ${value === t.id ? "border-brand font-semibold text-foreground" : "border-transparent text-muted-foreground"}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}