import React from "react";
import BetaTabs from "@/components/beta/modes/BetaTabs";

// Short names so all five kinds of return fit across a lane display. The ids are the
// return types in noReceiptModes, and each flow shows its full name once it is open.
const TABS = [
  { id: "receipt", label: "With receipt" },
  { id: "no_receipt", label: "No receipt" },
  { id: "manager_override", label: "Manager override" },
  { id: "csm_override", label: "CSM override" },
  { id: "no_id", label: "No receipt, no ID" },
];

// The kinds of return across the top of the beta Returns screen.
export default function BetaReturnTypeTabs({ value, onSelect }) {
  return <BetaTabs tabs={TABS} value={value} onSelect={onSelect} />;
}