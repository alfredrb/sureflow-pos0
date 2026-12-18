import React, { useMemo, useState } from "react";
import { Hash } from "lucide-react";
import { Button } from "@/components/ui/button";
import BetaActiveRequests from "@/components/beta/BetaActiveRequests";
import { CODE_TABS, activeCodes, codesForTab, codeIcon } from "@/lib/betaActions";

const ROLE = { csm: "CSM approval", manager: "Manager approval" };

// Full-screen action codes: every code the store runs as a tile, grouped by what it
// is for. A tile runs the code exactly as keying its number does.
export default function BetaActionCodes({ codes, storeId, registerId, onRun, onKeyIn }) {
  const [tab, setTab] = useState("most");
  const active = useMemo(() => activeCodes(codes, storeId), [codes, storeId]);
  const shown = codesForTab(active, tab);

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex flex-shrink-0 items-center justify-between gap-4 px-6 pt-5">
          <h1 className="font-heading text-2xl text-foreground">Action codes</h1>
          <Button variant="outline" onClick={onKeyIn} className="h-12 rounded-full border-foreground/60 px-6 text-base">
            <Hash className="h-4 w-4" /> Enter a code
          </Button>
        </div>

        <div className="flex flex-shrink-0 gap-2 overflow-x-auto border-b border-border px-6 pt-4 scrollbar-hide">
          {CODE_TABS.map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`whitespace-nowrap border-b-2 px-4 pb-3 text-lg ${tab === t.id ? "border-brand font-semibold text-foreground" : "border-transparent text-muted-foreground"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {shown.length === 0 && <p className="mt-10 text-center text-muted-foreground">No action codes in this group.</p>}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {shown.map(code => {
              const Icon = codeIcon(code);
              return (
                <button
                  key={code.id}
                  type="button"
                  onClick={() => onRun(String(code.code))}
                  className="flex min-h-[7rem] flex-col items-center justify-center gap-1.5 rounded-lg border border-brand/50 p-3 text-center text-brand hover:bg-brand/5 active:bg-brand/10"
                >
                  <Icon className="h-6 w-6" />
                  <span className="text-sm font-semibold leading-tight">{code.label}</span>
                  <span className="text-xs text-muted-foreground">
                    Code {code.code}{ROLE[code.requires_role] ? ` · ${ROLE[code.requires_role]}` : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <BetaActiveRequests registerId={registerId} />
    </div>
  );
}