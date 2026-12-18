import React from "react";

// What a beta screen shows before there is anything to work on.
export default function BetaEmpty({ icon: Icon, title, hint }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground">
      <Icon className="h-12 w-12" />
      <p className="text-lg text-foreground">{title}</p>
      {hint && <p className="max-w-sm text-base">{hint}</p>}
    </div>
  );
}