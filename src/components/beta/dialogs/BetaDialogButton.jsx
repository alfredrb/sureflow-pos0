import React from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const TONES = {
  primary: "bg-brand text-brand-foreground hover:bg-brand/90",
  critical: "bg-critical text-critical-foreground hover:bg-critical/90",
};

// Round button for the foot of a beta pop-up. No tone = the outlined way out.
export default function BetaDialogButton({ tone, busy = false, disabled, className = "", children, ...props }) {
  return (
    <Button
      variant={tone ? "default" : "outline"}
      disabled={disabled || busy}
      className={`h-12 rounded-full px-8 text-base ${TONES[tone] || ""} ${className}`}
      {...props}
    >
      {busy && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </Button>
  );
}