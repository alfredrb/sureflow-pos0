import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, BellRing } from "lucide-react";
import ActiveAlerts from "@/components/remote/mobile/ActiveAlerts";

// The blue "Active alerts" sheet pinned to the bottom of the Team view. It stays
// folded to one line until it is tapped, then opens over the staffing lists.
export default function AlertsBottomSheet({ groups, count }) {
  const [open, setOpen] = useState(false);
  const Icon = count > 0 ? BellRing : Bell;

  return (
    <div className="sticky bottom-0 z-10 mt-auto rounded-t-3xl bg-brand text-brand-foreground shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.35)]">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="w-full px-5 pt-2.5 pb-5 text-left">
        <span className="mx-auto mb-3 block h-1 w-12 rounded-full bg-brand-foreground/60" />
        <span className="flex items-center justify-between">
          <span className="font-heading text-lg font-bold">Active alerts</span>
          <span className="relative">
            <Icon className={`w-6 h-6 ${count > 0 ? "animate-pulse" : ""}`} />
            {count > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-card px-1 text-[11px] font-bold text-brand">{count}</span>
            )}
          </span>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
            <div className="max-h-[60vh] overflow-y-auto px-4 pb-6">
              <ActiveAlerts groups={groups} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}