// Shared action-code resolution logic used by the POS dispatcher.
// Keeps lookup + role gating in one place so the physical key and the on-screen
// button behave identically.

export const ACTION_LABELS = {
  void_item: "Void Item", abort_transaction: "Abort Transaction",
  void_cash_transaction: "Void Cash Transaction", void_transaction: "Abort Transaction (legacy)",
  discount_item: "Discount Item", discount_total: "Discount Total",
  discount_percent: "Percent Off Sale", associate_discount: "Associate Discount", csm_need: "CSM Specific Need",
  till_count: "Till Count", print_test_slip: "Print Test Slip",
  age_verify: "Age Verification", transfer_out: "Transfer Sale Out",
  transfer_in: "Retrieve Transferred Sale",
  price_check: "Price Check", no_sale: "No Sale", subtotal: "Subtotal",
  tax_exempt: "Tax Exempt", price_override: "Price Override", quantity: "Quantity",
  repeat_last: "Repeat Last", suspend: "Suspend", resume: "Resume", refund: "Refund",
  reprint_receipt: "Reprint Receipt", cash_management: "Cash Management",
  request_cash_pickup: "Request Cash Pickup", request_cash_advance: "Request Cash Advance",
  training_mode: "Training Mode", diagnostics: "Diagnostics", csm_help: "CSM Help",
  report_robbery: "Report Robbery", item_list: "Item Lookup", loyalty_lookup: "Loyalty Lookup",
  export_cash: "Cash History Export", supervisor_override: "Supervisor Override",
  csm_approval: "CSM Key Approval", print_config: "Print POS Configuration",
  register_tender_reading: "Register Reading Slip", eod_summary: "End Of Day Summary",
  print_action_codes: "Print Action Code List (Basic)",
  print_action_codes_advanced: "Print Action Code List (Advanced)",
  none: "None",
};

// Store-specific mappings win over the global (blank store_id) defaults.
export function resolveActionCode(codes, code, storeId = "") {
  const n = parseInt(code, 10);
  if (isNaN(n)) return null;
  const matches = codes.filter(c => Number(c.code) === n);
  return matches.find(c => c.store_id && c.store_id === storeId) ||
         matches.find(c => !c.store_id) ||
         matches[0] || null;
}

// Does this operator need a supervisor override to run this code?
//
// Two-person rule (maker-checker): EVERY role-gated action prompts for a supervisor,
// no matter who is signed on. A CSM or Manager running a return, void or price
// override needs a DIFFERENT CSM/Manager to authorize it — the signed-on role no
// longer waives the prompt, because a supervisor approving their own action is the
// exact exposure the rule exists to close. The approver-is-not-the-operator check
// itself lives in the override submit path.
//
// The one bypass is the lane's virtual CSM key: while it is turned (csmApproved),
// CSM-level actions run without re-prompting for the rest of the sale. That key is
// only ever turned by a second supervisor, so the two-person rule is already met
// and each action is attributed to the approver who turned it. Manager-level
// actions never ride the CSM key.
export function needsOverrideFor(requiredRole, operatorRole, csmApproved = false) {
  if (requiredRole === "csm") return !csmApproved;
  if (requiredRole === "manager") return true;
  return false;
}

// The IBM POS keyboard's Action Code key is mapped by hwdb onto F9, which the
// browser delivers reliably. Terminals with that keyboard use the physical key;
// everything else falls back to the on-screen button.
export const ACTION_CODE_KEY = "F9";
export const MAPPED_KEYBOARDS = ["3AA01194300"];

export function hasPhysicalActionCodeKey(register) {
  const model = (register?.keyboard_model || "").replace(/\s/g, "");
  return MAPPED_KEYBOARDS.some(m => model.includes(m));
}