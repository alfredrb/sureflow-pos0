// Pure helpers behind the phone layout of the Remote Workstation. Nothing here loads
// or writes data: it only reshapes what the page already holds into rows, tiles and
// alert cards.
import { AlertTriangle, Bell, CreditCard, DollarSign, KeyRound, LifeBuoy, Lock, LogOut, Moon, Package, ShieldAlert, ShoppingCart, User, UserCheck, Wifi, WifiOff, Wrench } from "lucide-react";
import { SCO_REASONS } from "@/lib/scoAssist";
import { getActiveCsmApprovals } from "@/components/admin/CSMApprovalStatus";

export const TONE = {
  critical: { bar: "border-l-destructive", text: "text-destructive", solid: "bg-destructive text-destructive-foreground" },
  warn: { bar: "border-l-warning", text: "text-warning", solid: "bg-warning text-warning-foreground" },
  ok: { bar: "border-l-success", text: "text-success", solid: "bg-success text-success-foreground" },
  info: { bar: "border-l-brand", text: "text-brand", solid: "bg-brand text-brand-foreground" },
  idle: { bar: "border-l-border", text: "text-muted-foreground", solid: "bg-muted text-muted-foreground" },
};

export const money = (n) => `$${(n || 0).toFixed(2)}`;
export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const roleLabel = (role) => (role === "manager" ? "Manager" : role === "csm" ? "CSM" : "Cashier");
export const initials = (name = "") =>
  name.trim().split(/\s+/).filter(Boolean).slice(0, 3).map((p) => p[0]).join("").toUpperCase() || "?";

// What one cashiered register shows on its tile: the most urgent thing first.
export function cashieredTile(reg, { pending = [], currentOp, activeTx }) {
  if (reg.paused) return { value: "Paused", sub: "Register Locked", tone: "critical", icon: Lock };
  if (pending.length > 0) return { value: "Override", sub: `${plural(pending.length, "request")} pending`, tone: "warn", icon: Bell };
  if (reg.remote_logout_requested) return { value: "Logging out", sub: currentOp?.full_name || "Remote Logout Requested", tone: "warn", icon: LogOut };
  if (activeTx) return { value: money(activeTx.subtotal), unit: "subtotal", sub: `${plural(activeTx.items?.length || 0, "item")} · In Progress`, tone: "ok", icon: DollarSign };
  if (currentOp) return { value: "Logged in", sub: currentOp.full_name, tone: "ok", icon: UserCheck };
  if (reg.status === "online") return { value: "Online", sub: "Not Logged In", tone: "idle", icon: Wifi };
  if (reg.status === "maintenance") return { value: "Maintenance", sub: "Not Logged In", tone: "idle", icon: Wrench };
  return { value: "Offline", sub: "Not Logged In", tone: "idle", icon: WifiOff };
}

// Same idea for a self-checkout lane, from its live customer state.
export function scoTile(state, request) {
  const lines = plural((state?.items || []).length, "line");
  if (request) return { value: "Needs help", sub: SCO_REASONS[request.reason] || request.reason, tone: "critical", icon: Bell };
  if (state?.lane_phase === "paying") return { value: "Paying", sub: `${money(state?.total)} · ${lines}`, tone: "ok", icon: CreditCard };
  if (state?.mode === "sale") return { value: money(state?.total), unit: "total", sub: `${lines} · In sale`, tone: "info", icon: ShoppingCart };
  return { value: "Idle", sub: "Nothing scanned", tone: "idle", icon: Moon };
}

// Who is signed on where. An attendant station is a cashiered register that oversees
// self-checkout lanes; everyone else signed on is a cashier.
export function buildStaffing({ cashieredRegisters, scoLanes, getCurrentOperator }) {
  const lanesByStation = {};
  scoLanes.forEach((l) => {
    if (!l.attendant_register_id) return;
    lanesByStation[l.attendant_register_id] = [...(lanesByStation[l.attendant_register_id] || []), l];
  });
  const rows = cashieredRegisters.map((reg) => ({
    reg, op: getCurrentOperator(reg.register_id), lanes: lanesByStation[reg.register_id] || [],
  }));
  const hosts = rows.filter((r) => r.reg.feature_attendant || r.lanes.length > 0);
  const others = rows.filter((r) => !hosts.includes(r));
  const signedOnHosts = hosts.filter((r) => r.op);
  return {
    hosts,
    cashiers: others.filter((r) => r.op),
    unstaffed: others.filter((r) => !r.op),
    hostsOn: signedOnHosts.length,
    lanesCovered: signedOnHosts.reduce((n, r) => n + r.lanes.length, 0),
    lanesTotal: scoLanes.length,
    staffed: rows.filter((r) => r.op).length,
    online: cashieredRegisters.filter((r) => r.status === "online").length,
    total: cashieredRegisters.length,
  };
}

const ACK = "Acknowledge";

// Every alert the page already tracks, as groups of cards, most urgent group first.
export function buildAlertGroups(d, on) {
  const nameOf = (id) => d.registers.find((r) => r.register_id === id)?.name || id;
  const newIds = new Set(d.newAudits.map((a) => a.id));
  const activeLimits = d.cashLimitAlerts.filter((a) => a.status === "active");
  const overtime = d.shiftAlerts.filter((a) => a.alert_type === "shift_overtime");
  const breaks = d.shiftAlerts.filter((a) => ["break_overtime", "lunch_overtime"].includes(a.alert_type));
  const shiftLine = (a) => ({ icon: User, text: `${a.register_id} · ${new Date(a.triggered_at).toLocaleTimeString()}` });

  const groups = [
    {
      key: "robbery", label: "ROBBERY ALERT", tone: "critical", total: d.robberies.length,
      onAckAll: () => on.ackRobberies(d.robberies),
      items: d.robberies.map((r) => ({
        id: r.id, title: r.register_name || r.register_id, tag: "Robbery",
        lines: [
          { icon: AlertTriangle, text: "Robbery reported" },
          { icon: User, text: `${r.operator_name} (${r.operator_id}) · ${new Date(r.timestamp).toLocaleString()}` },
        ],
        actions: [{ label: ACK, primary: true, onClick: () => on.ackRobberies([r]) }],
      })),
    },
    {
      key: "override", label: "Pending Override Requests", tone: "warn", total: d.pendingRequests.length,
      items: d.pendingRequests.map((r) => ({
        id: r.id, title: r.register_id, tag: "Override", since: r.created_date,
        lines: [
          { icon: ShieldAlert, text: `"${r.action}"` },
          { icon: User, text: r.requested_by_operator_name ? `Requested by ${r.requested_by_operator_name} (${r.requested_by_operator_id})` : `From register ${r.register_id}` },
        ],
        actions: [
          { label: "Decline", danger: true, onClick: () => on.decline(r) },
          { label: "Approve", primary: true, onClick: () => on.approve(r) },
        ],
      })),
    },
    {
      key: "sco", label: "Self-Checkout Lanes", tone: "critical", total: d.scoPending.length,
      items: d.scoPending.map((q) => ({
        id: q.id, title: nameOf(q.register_id), tag: "Needs help", since: q.created_date,
        lines: [
          { icon: LifeBuoy, text: SCO_REASONS[q.reason] || q.reason },
          ...(q.product_name || q.detail ? [{ icon: Package, text: [q.product_name, q.detail].filter(Boolean).join(" · ") }] : []),
        ],
        actions: [{ label: "View lane", primary: true, onClick: () => on.viewLane(q.register_id) }],
      })),
    },
    {
      key: "cash", label: "CASH REQUESTS", tone: "ok", total: d.cashRequests.length,
      items: d.cashRequests.map((r) => ({
        id: r.id, title: r.register_id, tag: "Cash", since: r.created_date,
        lines: [{ icon: DollarSign, text: r.detail }, { icon: User, text: r.operator_name || "Unknown" }],
        actions: [{ label: ACK, primary: true, onClick: () => on.ackCashRequest(r) }],
      })),
    },
    {
      key: "audit", label: "MANDATORY AUDITS PENDING", tone: "critical", total: d.audits.length,
      onAckAll: () => on.ackAudits(d.audits),
      items: d.audits.map((a) => ({
        id: a.id, title: a.register_name || a.register_id, tag: newIds.has(a.id) ? "Audit requested" : "Audit",
        lines: [
          { icon: AlertTriangle, text: newIds.has(a.id) ? "Manual Audit Request" : "Audit pending review" },
          { icon: DollarSign, text: `${money(a.total_counted)} counted` },
          { icon: User, text: `${a.operator_name} (${a.operator_id}) · ${new Date(a.audit_date).toLocaleString()}` },
        ],
        actions: [{ label: ACK, primary: true, onClick: () => on.ackAudits([a]) }],
      })),
    },
    {
      key: "limit", label: "CASH LIMIT EXCEEDED", tone: "critical", total: activeLimits.length,
      items: activeLimits.slice(0, 5).map((a) => ({
        id: a.id, title: a.register_name, tag: "Cash limit",
        lines: [
          { icon: DollarSign, text: `${money(a.actual_cash)} counted` },
          { icon: AlertTriangle, text: `Excess: ${money(a.excess_amount)} over $${a.cash_limit} limit` },
          { icon: User, text: a.operator_name },
        ],
      })),
    },
    {
      key: "overtime", label: "SHIFT OVERTIME LOCKOUT", tone: "critical", total: overtime.length,
      items: overtime.slice(0, 5).map((a) => ({
        id: a.id, title: a.operator_name, tag: "Overtime",
        lines: [{ icon: AlertTriangle, text: "30+ min past shift" }, shiftLine(a)],
      })),
    },
    {
      key: "break", label: "BREAK/LUNCH OVERDUE", tone: "warn", total: breaks.length,
      items: breaks.slice(0, 5).map((a) => ({
        id: a.id, title: a.operator_name, tag: a.alert_type === "break_overtime" ? "Break" : "Lunch",
        lines: [{ icon: AlertTriangle, text: `${a.alert_type === "break_overtime" ? "Break" : "Lunch"} overdue` }, shiftLine(a)],
      })),
    },
  ];

  // Lanes running under a turned CSM key are worth seeing, but nothing is waiting on them.
  const csm = getActiveCsmApprovals(d.logs);
  groups.push({
    key: "csm", label: "CSM KEY APPROVED LANES", tone: "info", total: csm.length, informational: true,
    items: csm.map((l) => ({
      id: l.id, title: nameOf(l.register_id), tag: "CSM key", since: l.created_date,
      lines: [
        { icon: KeyRound, text: `Approved by ${l.override_operator_name || "Unknown supervisor"}` },
        { icon: User, text: `Operator on lane: ${l.operator_name || "—"} · ends when the sale completes` },
      ],
    })),
  });

  return groups.filter((g) => g.total > 0);
}