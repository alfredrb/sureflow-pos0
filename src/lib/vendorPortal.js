import { base44 } from "@/api/base44Client";

// The vendor's session in this browser tab and the calls to the Vendor Portal server
// function. Only the session code is kept here, never the PIN.
const SESSION_KEY = "vendor_session";

export function loadVendorSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch { return null; }
}
export function clearVendorSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

export async function vendorApi(action, payload = {}) {
  const res = await base44.functions.invoke("vendorPortal", { action, ...payload });
  return res.data || {};
}

// Vendor ID + PIN are checked on the server.
export async function vendorSignIn(vendorId, pin) {
  const data = await vendorApi("sign_in", { operator_id: String(vendorId || "").trim(), pin: String(pin || "").trim() });
  if (data.ok) sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token: data.token, vendor: data.vendor }));
  return data;
}

export const money = (n) => `$${Number(n || 0).toFixed(2)}`;