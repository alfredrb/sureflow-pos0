import React from "react";
import { MoreHorizontal } from "lucide-react";

const pill = "border border-brand-foreground/80 text-brand-foreground transition-colors hover:bg-brand-foreground/15 active:bg-brand-foreground/25";

// The blue strip of one-tap actions above the sale.
export default function BetaActionBar({ actions, onMore }) {
  return (
    <div className="flex flex-shrink-0 items-center gap-3 overflow-x-auto bg-brand px-4 py-3 scrollbar-hide">
      {actions.map(({ label, icon: Icon, onClick, disabled }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          disabled={disabled}
          className={`flex h-12 flex-shrink-0 items-center gap-2 rounded-md px-4 text-sm font-medium disabled:pointer-events-none disabled:opacity-40 ${pill}`}
        >
          {Icon && <Icon className="h-4 w-4" />}
          {label}
        </button>
      ))}
      <button
        type="button"
        onClick={onMore}
        aria-label="More options"
        className={`ml-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full ${pill}`}
      >
        <MoreHorizontal className="h-5 w-5" />
      </button>
    </div>
  );
}