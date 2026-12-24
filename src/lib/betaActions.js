// How the beta register presents the store's own function keys and action codes.
// Nothing here decides what a key or code does or who may run it: that stays with
// the Function Keys and Action Codes setup and the shared dispatcher.
import {
  LifeBuoy, Bell, IdCard, Wallet, Banknote, Tag, Coins, DollarSign, Percent, FileText,
  PauseCircle, PlayCircle, Ban, RotateCcw, Receipt, Printer, GraduationCap, Wrench, Siren,
  ArrowLeftRight, Search, Award, Hash, Copy, Pencil, KeyRound, Download, ScrollText, BarChart3,
} from "lucide-react";
import { resolveActionCode } from "@/lib/actionCodeDispatch";
import { isTenderAction } from "@/lib/tenderKeys";

export const CODE_TABS = [
  { id: "most", label: "Most used" },
  { id: "sale", label: "Sale" },
  { id: "money", label: "Money" },
  { id: "help", label: "Help" },
  { id: "register", label: "Register" },
];

const SALE = ["void_item", "abort_transaction", "void_transaction", "discount_item", "discount_total", "discount_percent", "associate_discount",
  "price_check", "tax_exempt", "price_override", "quantity", "repeat_last", "suspend", "resume", "transfer_out",
  "transfer_in", "refund", "reprint_receipt", "item_list", "loyalty_lookup"];
const MONEY = ["void_cash_transaction", "no_sale", "cash_management", "request_cash_pickup", "request_cash_advance",
  "till_count", "export_cash", "register_tender_reading", "eod_summary"];
const HELP = ["csm_help", "csm_need", "age_verify", "supervisor_override", "csm_approval", "report_robbery"];
const MOST_USED = ["csm_help", "age_verify", "price_check", "request_cash_pickup", "suspend", "resume"];
const MOST_USED_NEEDS = ["NEED CHANGE", "NEED RECEIPT TAPE", "NEED BREAK"];

const tabOf = (action) => (SALE.includes(action) ? "sale" : MONEY.includes(action) ? "money" : HELP.includes(action) ? "help" : "register");

const ICONS = {
  csm_help: LifeBuoy, csm_need: Bell, age_verify: IdCard, request_cash_pickup: Wallet, request_cash_advance: Banknote,
  price_check: Tag, cash_management: Coins, till_count: Coins, no_sale: DollarSign, discount_item: Percent,
  discount_total: Percent, discount_percent: Percent, associate_discount: Percent, tax_exempt: FileText, suspend: PauseCircle, resume: PlayCircle,
  void_item: Ban, abort_transaction: Ban, void_transaction: Ban, void_cash_transaction: Ban, refund: RotateCcw,
  reprint_receipt: Receipt, print_config: Printer, print_test_slip: Printer, print_action_codes: Printer,
  print_action_codes_advanced: Printer, training_mode: GraduationCap, diagnostics: Wrench, report_robbery: Siren,
  transfer_out: ArrowLeftRight, transfer_in: ArrowLeftRight, item_list: Search, loyalty_lookup: Award, quantity: Hash,
  repeat_last: Copy, price_override: Pencil, supervisor_override: KeyRound, csm_approval: KeyRound, export_cash: Download,
  register_tender_reading: ScrollText, eod_summary: BarChart3,
};

export const codeIcon = (code) => ICONS[code.action] || Hash;

// The codes this store can run, one per number, with a store's own mapping winning
// over the chain default exactly as it does when the number is keyed in.
export function activeCodes(codes, storeId) {
  return [...new Set(codes.map(c => Number(c.code)))]
    .map(n => resolveActionCode(codes, n, storeId))
    .filter(c => c && c.status === "active")
    .sort((a, b) => a.code - b.code);
}

export const codesForTab = (codes, tab) =>
  codes.filter(c => (tab === "most"
    ? MOST_USED.includes(c.action) || (c.action === "csm_need" && MOST_USED_NEEDS.includes(c.action_param))
    : tabOf(c.action) === tab));

// Plain-word names for the store's function keys, whose own labels are cut short to
// fit a keycap. A key with no entry here keeps the label it was given.
const KEY_LABELS = {
  void_item: "Void last item", void_cash_transaction: "Void a completed cash sale", discount_item: "Discount last item (10%)",
  discount_total: "Discount sale (10%)", no_sale: "Open cash drawer", tax_exempt: "Tax exempt", price_override: "Price override",
  quantity: "Quantity", repeat_last: "Repeat last item", refund: "Returns", reprint_receipt: "Reprint receipt",
  cash_management: "Cash management", request_cash_pickup: "Request cash pickup", request_cash_advance: "Request cash advance",
  register_tender_reading: "Register reading", eod_summary: "End of day summary",
};
export const keyLabel = (fk) => KEY_LABELS[fk.action] || fk.label;

// Keys the More options panel does not repeat: tenders live on the payment screen, and
// these already have their own button on the checkout.
const ELSEWHERE = ["subtotal", "price_check", "suspend", "resume", "void_transaction", "abort_transaction", "none"];
export const moreOptionKeys = (functionKeys) =>
  functionKeys.filter(fk => !isTenderAction(fk.action) && !ELSEWHERE.includes(fk.action));

const NEEDS_ITEMS = ["void_item", "discount_item", "discount_total", "associate_discount", "quantity", "repeat_last"];
export const keyDisabled = (fk, { cartEmpty, hasReceipt }) =>
  (NEEDS_ITEMS.includes(fk.action) && cartEmpty) || (fk.action === "reprint_receipt" && !hasReceipt);

export const keyRole = (fk) => fk.requires_role || (fk.requires_supervisor ? "csm" : "none");