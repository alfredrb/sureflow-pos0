import React from "react";

const TONES = {
  warning: "bg-warning text-warning-foreground",
  critical: "bg-critical text-critical-foreground",
  success: "bg-success text-success-foreground",
};

// A short notice above the working area of a beta screen.
export default function BetaNotice({ tone = "warning", title, children }) {
  return (
    <p className={`flex-shrink-0 rounded-md px-4 py-2 text-sm ${TONES[tone]}`}>
      {title && <span className="font-semibold">{title} </span>}
      {children}
    </p>
  );
}