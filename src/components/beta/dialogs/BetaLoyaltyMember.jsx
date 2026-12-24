import React from "react";
import BetaDetailRows from "@/components/beta/dialogs/BetaDetailRows";
import BetaAmountBlock from "@/components/beta/dialogs/BetaAmountBlock";
import { formatPhone } from "@/lib/loyaltyPinpad";

// The member a loyalty lookup found: who they are and what they have in rewards.
export default function BetaLoyaltyMember({ member }) {
  const status = member.status || "active";
  return (
    <>
      <BetaDetailRows
        rows={[
          { label: "Name", value: member.name },
          { label: "Loyalty ID", value: member.loyalty_id },
          { label: "Phone", value: formatPhone(member.phone) },
          { label: "Email", value: member.email },
          { label: "Status", value: status.charAt(0).toUpperCase() + status.slice(1) },
        ]}
      />
      <BetaAmountBlock label="Rewards balance" amount={member.rewards_balance} />
    </>
  );
}