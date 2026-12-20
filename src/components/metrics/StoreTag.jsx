import React from "react";

// The store a row belongs to, shown when a report covers more than one store.
export default function StoreTag({ id, name }) {
  return (
    <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground" title={name}>{id}</span>
  );
}