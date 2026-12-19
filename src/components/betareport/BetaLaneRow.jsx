import React from "react";
import { betaModeLabel } from "@/lib/betaLane";
import { money, share, whole } from "@/lib/betaReport";

const settingOf = (register) => (!register ? "—" : register.feature_self_checkout ? "Self-checkout" : betaModeLabel(register));

// One lane on the beta report: its sales on each screen and the setting it has now.
export default function BetaLaneRow({ lane, showStore, storeName }) {
  const { register, standard, beta } = lane;
  return (
    <tr className="hover:bg-muted/50">
      <td className="px-5 py-3">
        <div className="flex items-center gap-2">
          {showStore && lane.store_id && (
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground" title={storeName}>{lane.store_id}</span>
          )}
          <div>
            <p className="font-medium text-foreground">{register?.name || lane.register_id || "No lane recorded"}</p>
            <p className="text-[11px] text-muted-foreground">{register ? lane.register_id : "No longer in Registers"}</p>
          </div>
        </div>
      </td>
      <td className="px-3 py-3 text-muted-foreground">{settingOf(register)}</td>
      <td className="px-3 py-3 text-right font-medium text-foreground">{whole(standard.sales)}</td>
      <td className="px-3 py-3 text-right text-muted-foreground">{money(standard.revenue)}</td>
      <td className="px-3 py-3 text-right font-medium text-foreground">{whole(beta.sales)}</td>
      <td className="px-3 py-3 text-right text-muted-foreground">{money(beta.revenue)}</td>
      <td className="px-5 py-3 text-right font-semibold text-brand">{share(beta.sales, standard.sales + beta.sales)}</td>
    </tr>
  );
}