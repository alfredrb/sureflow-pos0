import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/data";
import { UserPlus, ArrowLeft, IdCard, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { ROLE_GUIDES, getRoleGuideHtml } from "@/lib/roleTrainingGuides";
import JobCodeSelect from "@/components/jobcodes/JobCodeSelect";
import { jobCodeGrant, POS_ROLE_LABELS } from "@/lib/jobCodes";
import { ADMIN_ROLE_LABELS } from "@/lib/adminAccess";
import { useStoreScope } from "@/components/admin/StoreScopeProvider";
import { mirrorAdminScopeToUser } from "@/lib/adminScopeMirror";
import { logAuditEvent } from "@/lib/auditLogger";

const emptyEmp = { employee_id: "", full_name: "", email: "", phone: "", address_street: "", address_city: "", address_state: "", address_zip: "", hire_date: "", position: "", department: "", status: "active", emergency_contact_name: "", emergency_contact_phone: "", notes: "" };
const emptyOp = { operator_id: "", pin: "", role: "cashier", pos_access: true, company_id: "" };

const OP_RANGES = { manager: [1000, 1999], loss_prevention: [1000, 1999], csm: [2000, 2999], cashier: [3000, 3999], technician: [9000, 9999] };
const genOperatorIdForRole = (role) => {
  const r = OP_RANGES[role];
  if (!r) return "";
  return String(r[0] + Math.floor(Math.random() * (r[1] - r[0] + 1)));
};
const genPin = () => String(Math.floor(Math.random() * 10000)).padStart(4, "0");

export default function AdminEmployeeCreation() {
  const [emp, setEmp] = useState(emptyEmp);
  const [op, setOp] = useState(() => ({ ...emptyOp, operator_id: genOperatorIdForRole("cashier"), pin: genPin() }));
  const [saving, setSaving] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  // The job code the person is hired into. It sets their POS role and admin role.
  const [jobCode, setJobCode] = useState(null);
  const { baseAccess } = useStoreScope();

  const printOnboarding = (empData, opData, operatorId) => {
    const roleLabel = ROLE_GUIDES[opData.role]?.label || opData.role;
    const guideHtml = getRoleGuideHtml(opData.role);
    const today = new Date().toLocaleDateString();
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Employee Onboarding — ${empData.full_name}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; padding: 32px; }
  h1 { font-size: 22px; margin: 0 0 4px 0; }
  .sub { color: #64748b; font-size: 13px; margin: 0 0 24px 0; }
  h2 { font-size: 15px; margin: 28px 0 10px 0; padding-bottom: 6px; border-bottom: 2px solid #e2e8f0; color: #1e293b; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  td { padding: 6px 8px; vertical-align: top; }
  td.k { color: #64748b; width: 160px; font-weight: 600; }
  .creds { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 14px 16px; margin: 10px 0; }
  .creds h3 { margin: 0 0 8px 0; font-size: 14px; color: #1d4ed8; }
  .creds table td.k { color: #1d4ed8; }
  .pin { font-family: monospace; font-size: 16px; font-weight: bold; letter-spacing: 2px; }
  .note { color: #b91c1c; font-size: 12px; margin-top: 8px; }
  .footer { margin-top: 32px; color: #94a3b8; font-size: 11px; text-align: center; }
</style></head><body>
  <h1>SureFlow POS — Employee Onboarding</h1>
  <p class="sub">Generated ${today}</p>

  <h2>Employee Information</h2>
  <table>
    <tr><td class="k">Employee ID</td><td>${empData.employee_id}</td></tr>
    <tr><td class="k">Full Name</td><td>${empData.full_name}</td></tr>
    <tr><td class="k">Position</td><td>${empData.position || "—"}</td></tr>
    <tr><td class="k">Department</td><td>${empData.department || "—"}</td></tr>
    <tr><td class="k">Status</td><td>${empData.status}</td></tr>
    <tr><td class="k">Hire Date</td><td>${empData.hire_date || "—"}</td></tr>
    <tr><td class="k">Email</td><td>${empData.email || "—"}</td></tr>
    <tr><td class="k">Phone</td><td>${empData.phone || "—"}</td></tr>
    <tr><td class="k">Address</td><td>${[empData.address_street, empData.address_city, empData.address_state, empData.address_zip].filter(Boolean).join(", ") || "—"}</td></tr>
    <tr><td class="k">Emergency Contact</td><td>${empData.emergency_contact_name ? empData.emergency_contact_name + (empData.emergency_contact_phone ? " — " + empData.emergency_contact_phone : "") : "—"}</td></tr>
    ${empData.notes ? `<tr><td class="k">Notes</td><td>${empData.notes}</td></tr>` : ""}
  </table>

  <h2>POS Operator Credentials</h2>
  <div class="creds">
    <h3>Keep this information secure</h3>
    <table>
      <tr><td class="k">Operator ID</td><td class="pin">${operatorId}</td></tr>
      <tr><td class="k">PIN</td><td class="pin">${opData.pin}</td></tr>
      <tr><td class="k">Role</td><td>${roleLabel}</td></tr>
      <tr><td class="k">POS Access</td><td>${opData.pos_access ? "Enabled" : "Disabled"}</td></tr>
    </table>
    <p class="note">Do not share your PIN. Log in at the POS using your Operator ID and PIN.</p>
  </div>

  <h2>${roleLabel} Training Guide</h2>
  ${guideHtml}

  <p class="footer">SureFlow POS · Employee Onboarding Document · Confidential</p>
</body></html>`;
    const w = window.open("", "_blank");
    if (!w) { toast({ title: "Pop-up blocked", description: "Allow pop-ups to print the onboarding document.", variant: "destructive" }); return; }
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 350);
  };

  const setEmpF = (k, v) => setEmp(p => ({ ...p, [k]: v }));
  const onRoleChange = (v) => {
    setOp(p => ({ ...p, role: v, pos_access: v === "loss_prevention" ? false : true, operator_id: genOperatorIdForRole(v), pin: genPin() }));
  };
  const regenerate = () => setOp(p => ({ ...p, operator_id: genOperatorIdForRole(p.role), pin: genPin() }));
  const pickJobCode = (code) => {
    setJobCode(code);
    if (!code) return;
    setEmp(p => ({ ...p, position: code.title, department: code.department || p.department }));
    setOp(p => ({ ...p, role: code.pos_role, pos_access: code.pos_access !== false, operator_id: genOperatorIdForRole(code.pos_role) }));
  };

  const submit = async () => {
    if (!emp.employee_id.trim() || !emp.full_name.trim()) { toast({ title: "Employee ID and Full Name are required", variant: "destructive" }); return; }
    if (!op.pin.trim()) { toast({ title: "Operator PIN is required", variant: "destructive" }); return; }
    const operatorId = op.operator_id.trim() || emp.employee_id.trim();
    setSaving(true);
    try {
      const existing = await base44.entities.Operator.filter({ operator_id: operatorId });
      if (existing.length > 0) {
        toast({ title: "Operator ID already exists", description: `Operator "${operatorId}" already exists — choose another.`, variant: "destructive" });
        setSaving(false);
        return;
      }
      await base44.entities.Operator.create({
      operator_id: operatorId,
      full_name: emp.full_name,
      pin: op.pin,
      role: op.role,
      status: emp.status,
      email: emp.email,
      pos_access: op.pos_access,
      ...(jobCode ? jobCodeGrant(jobCode) : {})
      });
      await base44.entities.Employee.create({
        ...emp,
        hire_date: emp.hire_date || null,
        operator_id: operatorId
      });
      toast({ title: "Employee & Operator created", description: `${emp.full_name} — Operator ${operatorId} (${op.role})` });
      if (jobCode) {
        // The access came from the job code: copy it onto the login account and record it.
        const mirror = await mirrorAdminScopeToUser({ operator_id: operatorId, email: emp.email }).catch(() => ({ mirrored: false }));
        logAuditEvent({
          action: `Hired ${emp.full_name} Under Job Code ${jobCode.code}`,
          category: "permissions",
          description: `Operator ${operatorId} (${emp.full_name}) created from job code ${jobCode.code} (${jobCode.title}): POS role ${POS_ROLE_LABELS[jobCode.pos_role]}, admin role ${ADMIN_ROLE_LABELS[jobCode.admin_role]}. ${mirror.mirrored ? "Their login account was given the same access." : "No login account was updated with it."}`,
          page: "/admin/employee-creation",
          store_id: "",
          changes: [
            { field: "job_code", from: "", to: jobCode.code },
            { field: "role", from: "", to: jobCode.pos_role },
            { field: "admin_role", from: "", to: jobCode.admin_role },
          ],
        });
      }
      setJobCode(null);
      printOnboarding(emp, op, operatorId);
      setEmp(emptyEmp); setOp({ ...emptyOp, operator_id: genOperatorIdForRole("cashier"), pin: genPin() });
      navigate("/admin/operators");
    } catch (e) {
      toast({ title: "Error creating employee", description: e?.message || "Failed to create", variant: "destructive" });
    }
    setSaving(false);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 w-full max-w-3xl mx-auto">
      <button onClick={() => navigate("/admin/operators")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to Operators
      </button>

      <div className="flex items-center gap-2 mb-1">
        <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center"><UserPlus className="w-5 h-5 text-white" /></div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">New Employee</h1>
      </div>
      <p className="text-gray-500 text-sm mb-6">Enter the employee's info and POS operator details. An operator login is created automatically and linked to this employee.</p>

      {/* Employee Info */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Employee Info</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Employee ID *</label>
            <Input value={emp.employee_id} onChange={e => setEmpF("employee_id", e.target.value)} placeholder="e.g. EMP-001" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Full Name *</label>
            <Input value={emp.full_name} onChange={e => setEmpF("full_name", e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Email</label>
            <Input type="email" value={emp.email} onChange={e => setEmpF("email", e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Phone</label>
            <Input value={emp.phone} onChange={e => setEmpF("phone", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="text-sm font-medium text-gray-700 mb-1 block">Address</label>
            <Input value={emp.address_street} onChange={e => setEmpF("address_street", e.target.value)} placeholder="Street" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">City</label>
            <Input value={emp.address_city} onChange={e => setEmpF("address_city", e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">State</label>
              <Input value={emp.address_state} onChange={e => setEmpF("address_state", e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">ZIP</label>
              <Input value={emp.address_zip} onChange={e => setEmpF("address_zip", e.target.value)} />
            </div>
          </div>
          <div className="sm:col-span-2">
            <JobCodeSelect value={jobCode?.code || ""} access={baseAccess} onPick={pickJobCode} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Hire Date</label>
            <Input type="date" value={emp.hire_date} onChange={e => setEmpF("hire_date", e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Position / Title</label>
            <Input value={emp.position} onChange={e => setEmpF("position", e.target.value)} placeholder="e.g. Front End Cashier" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Department</label>
            <Input value={emp.department} onChange={e => setEmpF("department", e.target.value)} placeholder="e.g. Front End" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Status</label>
            <Select value={emp.status} onValueChange={v => setEmpF("status", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Emergency Contact</label>
            <Input value={emp.emergency_contact_name} onChange={e => setEmpF("emergency_contact_name", e.target.value)} placeholder="Name" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Emergency Phone</label>
            <Input value={emp.emergency_contact_phone} onChange={e => setEmpF("emergency_contact_phone", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="text-sm font-medium text-gray-700 mb-1 block">Notes</label>
            <Input value={emp.notes} onChange={e => setEmpF("notes", e.target.value)} />
          </div>
        </div>
      </div>

      {/* Operator Info */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-6">
        <h2 className="font-semibold text-gray-900 mb-1 flex items-center gap-2"><IdCard className="w-4 h-4 text-blue-600" /> Operator Info</h2>
        <p className="text-xs text-gray-500 mb-4">This creates the POS login for this employee. Operator ID defaults to the Employee ID if left blank.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Operator ID</label>
            <div className="flex gap-2">
              <Input value={op.operator_id} onChange={e => setOp(p => ({ ...p, operator_id: e.target.value }))} placeholder="generated by role" />
              <Button type="button" variant="outline" onClick={regenerate} className="shrink-0">Regenerate</Button>
            </div>
            <p className="text-xs text-gray-400 mt-1">Auto-generated by role: 1xxx Manager/LP · 2xxx CSM · 3xxx Cashier · 9xxx Tech.</p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">PIN *</label>
            <div className="flex gap-2">
              <Input type={showPin ? "text" : "password"} value={op.pin} onChange={e => setOp(p => ({ ...p, pin: e.target.value }))} placeholder="e.g. 1234" />
              <Button type="button" variant="outline" onClick={() => setShowPin(v => !v)} className="shrink-0 px-3" title={showPin ? "Hide PIN" : "Show PIN"}>
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </Button>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">Role</label>
            <Select value={op.role} onValueChange={onRoleChange} disabled={!!jobCode}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="cashier">Cashier</SelectItem>
                <SelectItem value="csm">CSM</SelectItem>
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="technician">Technician</SelectItem>
                <SelectItem value="loss_prevention">Loss Prevention</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <div className="flex items-center justify-between rounded-lg border border-gray-100 p-3 w-full">
              <div>
                <p className="text-sm font-medium text-gray-700">POS Access</p>
                <p className="text-xs text-gray-400">{jobCode ? `Role and POS access are set by job code ${jobCode.code}.` : "Allow login to the POS terminal."}</p>
              </div>
              <Switch checked={op.pos_access} disabled={!!jobCode} onCheckedChange={v => setOp(p => ({ ...p, pos_access: v }))} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={() => navigate("/admin/operators")} className="flex-1">Cancel</Button>
        <Button onClick={submit} disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700">
          {saving ? "Creating…" : "Create Employee & Operator"}
        </Button>
      </div>
    </div>
  );
}