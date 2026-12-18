import { base44, invalidateEntity } from "@/api/data";
import { storeToday } from "@/lib/storeDate";

// Register sign-on rules for the beta sign-in, the same ones the standard sign-on
// enforces: ID + PIN checked on the server, POS access, clocked in, not on lunch,
// scheduled lunch not overdue, and not already signed on at another register.
const openToday = (e, today) =>
  (e.date === today || (e.clock_in && e.clock_in.split("T")[0] === today)) && e.status !== "closed";

const rejected = (title, message) => ({ status: "rejected", title, message });

export async function checkSignOn(operatorId, pin) {
  const auth = await base44.functions.invoke("verifyOperatorPin", { operator_id: operatorId, pin, require_active: true });
  const op = auth.data?.operator;
  if (!op || op.pos_access === false) return rejected("Operator not found", "Check the Operator ID and PIN and try again.");

  // A sign-on decision is made on current records: someone who clocked in or signed
  // off another register a moment ago must not be turned away by an earlier read.
  ["TimeClockEntry", "Shift", "RegisterLog"].forEach(invalidateEntity);
  const today = storeToday();
  const entries = await base44.entities.TimeClockEntry.filter({ operator_id: op.operator_id }, "-created_date", 50);
  const entry = entries.find(e => openToday(e, today));
  if (!entry) return rejected("Not clocked in", "Clock in at the time clock before signing on to the register.");
  if (entry.status === "on_meal") return rejected("On lunch", "End your lunch before using the register.");

  const shift = (await base44.entities.Shift.filter({ operator_id: op.operator_id, date: today }))[0];
  if (shift?.lunch_start) {
    const [h, m] = shift.lunch_start.split(":").map(Number);
    const lunchStart = new Date();
    lunchStart.setHours(h, m, 0, 0);
    const taken = !!(entry.meal_start && entry.meal_end);
    const clockedInAfter = entry.clock_in && new Date(entry.clock_in) >= lunchStart;
    if (!taken && !clockedInAfter && new Date() >= lunchStart) return { status: "lunch", operator: op, shift };
  }

  const here = sessionStorage.getItem("pos_register_num");
  const logs = await base44.entities.RegisterLog.filter({ operator_id: op.operator_id }, "-created_date", 100);
  const last = logs.find(l => l.event_type === "login" || l.event_type === "logout");
  if (last?.event_type === "login" && last.register_id !== here) {
    return { status: "conflict", operator: op, otherRegister: last.register_id };
  }
  return { status: "ok", operator: op };
}

// Writes the same register log entries the standard sign-on writes when a CSM or
// Manager lets an operator through a lunch lockout or a second register.
export async function recordSignOnOverride(gate, sup) {
  const op = gate.operator;
  const here = sessionStorage.getItem("pos_register_num");
  const who = { operator_id: op.operator_id, operator_name: op.full_name, operator_role: op.role };
  const by = { override_operator_id: sup.operator_id, override_operator_name: sup.full_name };
  if (gate.status === "conflict") {
    await base44.entities.RegisterLog.create({
      ...who, event_type: "logout", register_id: gate.otherRegister,
      detail: `Force logout — logged in at ${here} via dual-login override by ${sup.full_name}`,
    });
    await base44.entities.RegisterLog.create({
      ...who, ...by, event_type: "override", register_id: here,
      detail: `Dual register login override — already logged in at ${gate.otherRegister}, authorized by ${sup.full_name}`,
      override_action: "Dual Register Login",
    });
    return;
  }
  await base44.entities.RegisterLog.create({
    ...who, ...by, event_type: "override", register_id: here,
    detail: `Lunch lockout override — scheduled lunch ${gate.shift.lunch_start} passed; authorized by ${sup.full_name} to continue working.`,
    override_action: "Lunch Lockout Override",
  });
}