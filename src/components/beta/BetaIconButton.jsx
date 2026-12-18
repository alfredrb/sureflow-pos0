import React from "react";

// Round icon button for the beta register's top bar, with an optional count badge.
export default function BetaIconButton({ icon: Icon, label, onClick, badge = 0, alert = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`relative flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
        alert ? "border-warning bg-warning text-warning-foreground" : "border-background/25 text-background hover:bg-background/10"
      }`}
    >
      <Icon className="h-5 w-5" />
      {badge > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-critical px-1 text-[10px] font-bold text-critical-foreground">
          {badge}
        </span>
      )}
    </button>
  );
}