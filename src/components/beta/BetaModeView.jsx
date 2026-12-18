import React from "react";
import POSTechnicianPanel from "@/components/POSTechnicianPanel";
import BetaReturns from "@/components/beta/modes/BetaReturns";
import BetaExchange from "@/components/beta/modes/BetaExchange";
import BetaCustomerService from "@/components/beta/modes/BetaCustomerService";
import BetaScoLanes from "@/components/beta/modes/BetaScoLanes";

// The register's other modes on the beta. Returns, exchange, customer service and
// self-checkout oversight have their own beta screens over the standard register's
// rules. Diagnostics keeps the standard technician screen.
export default function BetaModeView({ lane }) {
  const { posMode } = lane;
  if (posMode === "returns") return <BetaReturns lane={lane} />;
  if (posMode === "exchange") return <BetaExchange lane={lane} />;
  if (posMode === "cs") return <BetaCustomerService lane={lane} />;
  if (posMode === "sco") return <BetaScoLanes lane={lane} />;
  return (
    <div className="flex flex-1 overflow-hidden bg-[#0a0e27]">
      <div className="flex flex-1 flex-col overflow-hidden">
        <POSTechnicianPanel
          operator={lane.operator}
          loadData={lane.loadData}
          writeLog={lane.writeLog}
          toast={lane.toast}
          registerFeatures={lane.registerFeatures}
          onUpdateFeatures={lane.handleUpdateFeatures}
        />
      </div>
    </div>
  );
}