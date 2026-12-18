import React from "react";

const TONES = {
  brand: "bg-brand text-brand-foreground",
  success: "bg-success text-success-foreground",
  warning: "bg-warning text-warning-foreground",
  critical: "bg-critical text-critical-foreground",
};

// Round icon above the title of a beta notice, coloured by what the notice means.
export default function BetaDialogMark({ icon: Icon, tone = "brand" }) {
  return (
    <span className={`flex h-14 w-14 items-center justify-center rounded-full ${TONES[tone]}`}>
      <Icon className="h-7 w-7" />
    </span>
  );
}