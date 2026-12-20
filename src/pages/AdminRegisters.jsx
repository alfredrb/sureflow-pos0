import React, { useState, useEffect, useMemo } from "react";
import { base44 } from "@/api/data";
import { listAll } from "@/lib/listAll";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import { Plus, Edit2, Trash2, Monitor, Wifi, WifiOff, Wrench, ToggleLeft, ToggleRight, Building2, Server } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import HardwareProfileSection from "@/components/registers/HardwareProfileSection";
import PinpadProfileSection from "@/components/registers/PinpadProfileSection";
import PrinterTransportSection from "@/components/registers/PrinterTransportSection";
import DrawerTransportSection from "@/components/registers/DrawerTransportSection";
import { drawerTransportLabel, DRAWER_BRIDGE_PORT } from "@/lib/drawerProfiles";
import PoleDisplaySection from "@/components/registers/PoleDisplaySection";
import CustomerMonitorSection from "@/components/registers/CustomerMonitorSection";
import SelfCheckoutSection from "@/components/registers/SelfCheckoutSection";
import BetaRegisterSection from "@/components/registers/BetaRegisterSection";
import { betaModeOf, betaStoreSet, laneBetaLabel } from "@/lib/betaLane";
import { pinpadLabel } from "@/lib/pinpadProfiles";
import { poleLabel } from "@/lib/poleDisplayProfiles";
import PXEBootstrapDialog from "@/components/registers/PXEBootstrapDialog";
import HardwareAuditChecklist from "@/components/registers/HardwareAuditChecklist";
import RegisterTestPrintButton from "@/components/registers/RegisterTestPrintButton";
import HardwareModelSelect from "@/components/registers/HardwareModelSelect";
import { profilesByType, keyboardModelOptions } from "@/lib/hardwareModels";
import { logAuditEvent, diffChanges } from "@/lib/auditLogger";
import { scopeRegisters } from "@/lib/cashScope";
import { useStoreScope } from "@/components/admin/StoreScopeProvider";

const emptyReg = { beta_mode: "optional", register_id: "", name: "", location: "", status: "offline", ip_address: "", subnet_mask: "255.255.255.0", gateway: "", assigned_operator: "", cash_limit: 5000, feature_returns: false, feature_customer_service: false, feature_exchange: false, feature_self_checkout: false, feature_attendant: false, attendant_register_id: "", printer_status: "unknown", scanner_status: "unknown", cash_drawer_status: "unknown", printer_model: "", printer_ip: "", printer_transport: "ethernet", printer_fallback_ip: "", scanner_model: "", cash_drawer_model: "", printer_serial: "", scanner_serial: "", cash_drawer_serial: "", drawer_transport: "printer_dk", drawer_bridge_ip: "", drawer_bridge_port: DRAWER_BRIDGE_PORT, drawer_model: "", terminal_model: "", terminal_serial: "", mac_address: "", boot_profile: "local_disk", keyboard_model: "", soft_keyboard_disabled: false, scanner_interface: "usb_hid", pxe_vlan: "", backend_vlan: "", pinpad_model: "", pinpad_ip: "", pinpad_serial: "", pole_display_model: "", pole_display_ip: "", pole_display_serial: "", customer_monitor_enabled: false, customer_monitor_resolution: "1920x1080", customer_monitor_orientation: "landscape", customer_monitor_serial: "", store_id: "" };

const AUDIT_FIELDS = ["beta_mode", "register_id", "name", "location", "status", "ip_address", "subnet_mask", "gateway", "assigned_operator", "cash_limit", "feature_returns", "feature_customer_service", "feature_exchange", "feature_self_checkout", "feature_attendant", "attendant_register_id", "printer_model", "printer_ip", "printer_transport", "printer_fallback_ip", "printer_serial", "printer_status", "scanner_model", "scanner_serial", "scanner_status", "cash_drawer_model", "cash_drawer_serial", "cash_drawer_status", "drawer_transport", "drawer_bridge_ip", "drawer_bridge_port", "drawer_model", "terminal_model", "terminal_serial", "mac_address", "boot_profile", "keyboard_model", "soft_keyboard_disabled", "scanner_interface", "pxe_vlan", "backend_vlan", "pinpad_model", "pinpad_ip", "pinpad_serial", "pole_display_model", "pole_display_ip", "pole_display_serial", "customer_monitor_enabled", "customer_monitor_resolution", "customer_monitor_orientation", "customer_monitor_serial", "store_id"];

const FEATURES = [
  { key: "feature_returns", label: "Returns / Refunds", description: "Allow cashiers to process item returns" },
  { key: "feature_exchange", label: "Item Exchange", description: "Allow cashiers to exchange items from a prior transaction" },
  { key: "feature_customer_service", label: "Customer Service Mode", description: "Enable CS mode features (baseline)" },
];

export default function AdminRegisters() {
  const [registers, setRegisters] = useState([]);
  const [operators, setOperators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ ...emptyReg });
  const [pxeRegister, setPxeRegister] = useState(null);
  const [library, setLibrary] = useState([]);
  const [keyboardLayouts, setKeyboardLayouts] = useState([]);
  const { toast } = useToast();

  // One library fetch feeds every model dropdown in the dialog.
  const terminalProfiles = useMemo(() => profilesByType(library, "terminal"), [library]);
  const printerProfiles = useMemo(() => profilesByType(library, "printer"), [library]);
  const scannerProfiles = useMemo(() => profilesByType(library, "scanner"), [library]);
  const drawerProfiles = useMemo(() => profilesByType(library, "cash_drawer"), [library]);
  const keyboardOptions = useMemo(() => keyboardModelOptions(keyboardLayouts, library), [keyboardLayouts, library]);

  // A store manager or CSM configures their own lanes; a technician sees the lanes at
  // the stores they service. Only HQ's chain-wide view shows the whole fleet, and
  // selecting a store in the header narrows this page to that store's lanes.
  const { access, isChainWide, stores } = useStoreScope();
  const scopedRegisters = useMemo(() => scopeRegisters(access, registers), [access, registers]);
  const defaultStoreId = access.storeScope === "all" ? "" : (access.storeScope[0] || "");
  const storeNames = useMemo(
    () => Object.fromEntries((stores || []).map(s => [s.store_number, s.name])),
    [stores]
  );
  // Stores HQ has switched the beta register on for. A lane's own beta setting only
  // applies inside one of them.
  const betaStores = useMemo(() => betaStoreSet(stores), [stores]);

  const load = async () => {
    const [regs, ops, hardware, layouts] = await Promise.all([
      listAll(base44.entities.Register),
      base44.entities.Operator.filter({ status: "active" }),
      base44.entities.HardwareLibrary.filter({ active: true }),
      base44.entities.KeyboardLayout.filter({ active: true }),
    ]);
    setRegisters(regs); setOperators(ops); setLibrary(hardware); setKeyboardLayouts(layouts); setLoading(false);
  };
  useEffect(() => { load(); }, []);
  useRealtimeSync("Register", load, { intervalMs: 20000 });

  // A new lane is created into the creator's own store, so a scoped admin can never
  // add a register that lands in someone else's store.
  const openNew = () => { setEditing(null); setForm({ ...emptyReg, store_id: defaultStoreId }); setDialogOpen(true); };
  const openEdit = (r) => {
    setEditing(r);
    setForm({ beta_mode: r.beta_mode || "optional", register_id: r.register_id, name: r.name, location: r.location || "", status: r.status, ip_address: r.ip_address || "", subnet_mask: r.subnet_mask || "255.255.255.0", gateway: r.gateway || "", assigned_operator: r.assigned_operator || "", cash_limit: r.cash_limit || 5000, feature_returns: r.feature_returns || false, feature_customer_service: r.feature_customer_service || false, feature_exchange: r.feature_exchange || false, feature_self_checkout: r.feature_self_checkout || false, feature_attendant: r.feature_attendant || false, attendant_register_id: r.attendant_register_id || "", printer_status: r.printer_status || "unknown", scanner_status: r.scanner_status || "unknown", cash_drawer_status: r.cash_drawer_status || "unknown", printer_model: r.printer_model || "", printer_ip: r.printer_ip || "", printer_transport: r.printer_transport || "ethernet", printer_fallback_ip: r.printer_fallback_ip || "", scanner_model: r.scanner_model || "", cash_drawer_model: r.cash_drawer_model || "", printer_serial: r.printer_serial || "", scanner_serial: r.scanner_serial || "", cash_drawer_serial: r.cash_drawer_serial || "", drawer_transport: r.drawer_transport || "printer_dk", drawer_bridge_ip: r.drawer_bridge_ip || "", drawer_bridge_port: r.drawer_bridge_port || DRAWER_BRIDGE_PORT, drawer_model: r.drawer_model || "", terminal_model: r.terminal_model || "", terminal_serial: r.terminal_serial || "", mac_address: r.mac_address || "", boot_profile: r.boot_profile || "local_disk", keyboard_model: r.keyboard_model || "", soft_keyboard_disabled: !!r.soft_keyboard_disabled, scanner_interface: r.scanner_interface || "usb_hid", pxe_vlan: r.pxe_vlan || "", backend_vlan: r.backend_vlan || "", pinpad_model: r.pinpad_model || "", pinpad_ip: r.pinpad_ip || "", pinpad_serial: r.pinpad_serial || "", pole_display_model: r.pole_display_model || "", pole_display_ip: r.pole_display_ip || "", pole_display_serial: r.pole_display_serial || "", customer_monitor_enabled: r.customer_monitor_enabled || false, customer_monitor_resolution: r.customer_monitor_resolution || "1920x1080", customer_monitor_orientation: r.customer_monitor_orientation || "landscape", customer_monitor_serial: r.customer_monitor_serial || "", store_id: r.store_id || "" });
    setDialogOpen(true);
  };

  const logRegisterChange = (action, reg) => {
    base44.entities.RegisterLog.create({
      event_type: "register_change",
      operator_id: "",
      operator_name: "ADMIN",
      operator_role: "admin",
      register_id: reg.register_id || form.register_id || "—",
      register_name: reg.name || form.name || "",
      detail: action
    });
  };

  const save = async () => {
    try {
      if (editing) {
        await base44.entities.Register.update(editing.id, form);
        logRegisterChange(`Register edited: ${form.name} (${form.register_id}) — status: ${form.status}`, form);
        logAuditEvent({
          action: "Provisioned Terminal Hardware",
          category: "register",
          description: `Updated register ${form.name} (${form.register_id}) — terminal: ${form.terminal_model || "—"}, scanner: ${form.scanner_model || "—"} (${form.scanner_interface}), keyboard: ${form.keyboard_model || "—"}, boot profile: ${form.boot_profile}, printer transport: ${form.printer_transport === "usb_bridge" ? `USB bridged at the lane (${form.printer_ip || "no IP set"}), Ethernet fallback ${form.printer_fallback_ip || "not set"}` : `Ethernet (${form.printer_ip || "no IP set"})`}, customer pinpad: ${form.pinpad_model ? `${pinpadLabel(form.pinpad_model)} at ${form.pinpad_ip || "no IP set"}` : "none"}, pole display: ${form.pole_display_model ? poleLabel(form.pole_display_model) : "none"}, customer monitor: ${form.customer_monitor_enabled ? `${form.customer_monitor_resolution || "1920x1080"} ${form.customer_monitor_orientation || "landscape"}` : "none"}, cash drawer: ${drawerTransportLabel(form.drawer_transport)}${form.drawer_transport === "usb_direct" ? ` — bridge ${form.drawer_bridge_ip || "lane IP"}:${form.drawer_bridge_port || DRAWER_BRIDGE_PORT}, model ${form.drawer_model || "standard ESC p"}` : ""}.`,
          page: "/admin/registers",
          // A lane's own store, not the admin's current view — a chain-wide HQ session
          // still changed one specific store's hardware.
          store_id: form.store_id || editing.store_id || "",
          // A lane saved before the beta setting existed reads as Optional, so saving it
          // unchanged is not logged as a change to the setting.
          changes: diffChanges({ ...editing, beta_mode: betaModeOf(editing) }, form, AUDIT_FIELDS),
        });
        toast({ title: "Register updated" });
      } else {
        await base44.entities.Register.create(form);
        logRegisterChange(`Register created: ${form.name} (${form.register_id})`, form);
        logAuditEvent({
          action: "Created Register",
          category: "register",
          description: `Created register ${form.name} (${form.register_id}) with boot profile ${form.boot_profile}, terminal ${form.terminal_model || "—"}, scanner ${form.scanner_model || "—"}.`,
          page: "/admin/registers",
          store_id: form.store_id || "",
          changes: diffChanges({}, form, AUDIT_FIELDS),
        });
        toast({ title: "Register added" });
      }
      setDialogOpen(false); load();
    } catch (e) { toast({ title: "Error", variant: "destructive" }); }
  };

  const remove = async (r) => {
    if (!confirm(`Delete ${r.name}?`)) return;
    await base44.entities.Register.delete(r.id);
    logRegisterChange(`Register deleted: ${r.name} (${r.register_id})`, r);
    logAuditEvent({
      action: "Deleted Register",
      category: "register",
      description: `Deleted register ${r.name} (${r.register_id}) — MAC ${r.mac_address || "—"}, boot profile ${r.boot_profile || "—"}.`,
      page: "/admin/registers",
      store_id: r.store_id || "",
    });
    toast({ title: "Register deleted" }); load();
  };

  const statusIcon = { online: <Wifi className="w-4 h-4 text-emerald-500" />, offline: <WifiOff className="w-4 h-4 text-gray-400" />, maintenance: <Wrench className="w-4 h-4 text-amber-500" /> };
  const statusColor = { online: "bg-emerald-100 text-emerald-700", offline: "bg-gray-100 text-gray-500", maintenance: "bg-amber-100 text-amber-700" };

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>;

  return (
    <div className="p-4 sm:p-6 lg:p-8 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Registers</h1>
          <p className="text-gray-500 text-sm mt-1">{scopedRegisters.length} registers configured</p>
        </div>
        <Button onClick={openNew} className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto"><Plus className="w-4 h-4 mr-2" /> Add Register</Button>
      </div>

      <HardwareAuditChecklist registers={scopedRegisters} />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {scopedRegisters.map(r => (
          <div key={r.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center">
                  <Monitor className="w-5 h-5 text-gray-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{r.name}</p>
                  <p className="text-xs text-gray-400">{r.register_id}</p>
                </div>
              </div>
              <span className={`text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1 ${statusColor[r.status]}`}>
                {statusIcon[r.status]} {r.status}
              </span>
            </div>
            <div className="space-y-1.5 text-sm mb-4">
              {isChainWide && (
                <div className="flex justify-between"><span className="text-gray-400">Store</span><span className="text-gray-700 text-xs">{r.store_id ? `${r.store_id}${storeNames[r.store_id] ? ` · ${storeNames[r.store_id]}` : ""}` : "Unassigned"}</span></div>
              )}
              <div className="flex justify-between"><span className="text-gray-400">Location</span><span className="text-gray-700">{r.location || "—"}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">IP</span><span className="text-gray-700 font-mono text-xs">{r.ip_address || "—"}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Operator</span><span className="text-gray-700">{r.assigned_operator || "Unassigned"}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Terminal</span><span className="text-gray-700 text-xs">{r.terminal_model || "—"}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Printer</span><span className="text-gray-700 text-xs">{r.printer_model || "—"}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Printer IP</span><span className="text-gray-700 font-mono text-xs">{r.printer_ip || "—"}{r.printer_transport === "usb_bridge" ? " (USB)" : ""}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Scanner</span><span className="text-gray-700 text-xs">{r.scanner_model || "—"}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Drawer</span><span className="text-gray-700 text-xs">{r.drawer_transport === "usb_direct" ? "USB (reserved)" : "Printer DK (SDL)"}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Pinpad</span><span className="text-gray-700 text-xs">{r.pinpad_model ? `${pinpadLabel(r.pinpad_model)}${r.pinpad_ip ? ` · ${r.pinpad_ip}` : ""}` : "—"}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Pole Display</span><span className="text-gray-700 text-xs">{r.pole_display_model ? poleLabel(r.pole_display_model) : "—"}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Customer Monitor</span><span className="text-gray-700 text-xs">{r.customer_monitor_enabled ? `${r.customer_monitor_resolution || "1920x1080"} ${r.customer_monitor_orientation || "landscape"}` : "—"}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Self-Checkout</span><span className="text-gray-700 text-xs">{r.feature_self_checkout ? `Yes${r.attendant_register_id ? ` · att. ${r.attendant_register_id}` : ""}` : r.feature_attendant ? "Attendant station" : "—"}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">MAC</span><span className="text-gray-700 font-mono text-xs">{r.mac_address || "—"}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Boot Profile</span><span className="text-gray-700 text-xs">{r.boot_profile || "local_disk"}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Beta Register</span><span className="text-gray-700 text-xs">{r.feature_self_checkout ? "—" : laneBetaLabel(r, betaStores.has(r.store_id))}</span></div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => openEdit(r)} className="flex-1"><Edit2 className="w-3 h-3 mr-1" /> Edit</Button>
              <Button variant="outline" size="sm" onClick={() => setPxeRegister(r)} className="flex-1"><Server className="w-3 h-3 mr-1" /> PXE</Button>
              <RegisterTestPrintButton register={r} />
              <Button variant="outline" size="sm" onClick={() => remove(r)} className="text-red-600 hover:text-red-700 hover:bg-red-50"><Trash2 className="w-3 h-3" /></Button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit Register" : "New Register"}</DialogTitle></DialogHeader>
          <div className="space-y-4 pb-6">
            <div className="grid grid-cols-2 gap-4">
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Register ID</label><Input value={form.register_id} onChange={e => setForm({ ...form, register_id: e.target.value })} placeholder="REG-004" /></div>
              <div><label className="text-sm font-medium text-gray-700 mb-1 block">Name</label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            </div>
            <div><label className="text-sm font-medium text-gray-700 mb-1 block">Location</label><Input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} /></div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Status</label>
              <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="offline">Offline</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Assigned Operator</label>
              <Select value={form.assigned_operator} onValueChange={v => setForm({ ...form, assigned_operator: v })}>
                <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>Unassigned</SelectItem>
                  {operators.map(op => <SelectItem key={op.id} value={op.full_name}>{op.full_name} ({op.operator_id})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Cash Drawer Limit</label>
              <Input type="number" min="0" step="100" value={form.cash_limit} onChange={e => setForm({ ...form, cash_limit: parseFloat(e.target.value) })} placeholder="5000" />
              <p className="text-xs text-gray-400 mt-1">Maximum cash before audit required</p>
            </div>
            <div className="border-t pt-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Feature Configuration</h3>
              <div className="space-y-2">
                {FEATURES.map(f => (
                  <div key={f.key} className="flex items-center justify-between p-3 rounded-lg border border-gray-100 bg-gray-50">
                    <div>
                      <p className="text-sm font-medium text-gray-800">{f.label}</p>
                      <p className="text-xs text-gray-400">{f.description}</p>
                    </div>
                    <button
                      onClick={() => setForm(prev => ({ ...prev, [f.key]: !prev[f.key] }))}
                      className="flex-shrink-0"
                    >
                      {form[f.key]
                        ? <ToggleRight className="w-8 h-8 text-blue-600" />
                        : <ToggleLeft className="w-8 h-8 text-gray-300" />
                      }
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t pt-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Network Configuration</h3>
              <div className="grid grid-cols-1 gap-3">
                <div><label className="text-sm font-medium text-gray-700 mb-1 block">IP Address</label><Input value={form.ip_address} onChange={e => setForm({ ...form, ip_address: e.target.value })} placeholder="192.168.1.101" className="font-mono text-sm" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="text-sm font-medium text-gray-700 mb-1 block">Subnet Mask</label><Input value={form.subnet_mask} onChange={e => setForm({ ...form, subnet_mask: e.target.value })} className="font-mono text-sm" /></div>
                  <div><label className="text-sm font-medium text-gray-700 mb-1 block">Gateway</label><Input value={form.gateway} onChange={e => setForm({ ...form, gateway: e.target.value })} className="font-mono text-sm" /></div>
                </div>
              </div>
            </div>
            <div className="border-t pt-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Connected Hardware</h3>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1 block">Terminal / Computer Model</label>
                    <HardwareModelSelect value={form.terminal_model} onChange={v => setForm({ ...form, terminal_model: v })} options={terminalProfiles} placeholder="Select a terminal" />
                  </div>
                  <div><label className="text-sm font-medium text-gray-700 mb-1 block">Terminal Serial</label><Input value={form.terminal_serial} onChange={e => setForm({ ...form, terminal_serial: e.target.value })} placeholder="Serial number" className="font-mono text-sm" /></div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1 block">Printer Model</label>
                    <HardwareModelSelect value={form.printer_model} onChange={v => setForm({ ...form, printer_model: v })} options={printerProfiles} placeholder="Select a printer" />
                  </div>
                  <div><label className="text-sm font-medium text-gray-700 mb-1 block">Printer Serial</label><Input value={form.printer_serial} onChange={e => setForm({ ...form, printer_serial: e.target.value })} className="font-mono text-sm" /></div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1 block">Printer Status</label>
                    <Select value={form.printer_status} onValueChange={v => setForm({ ...form, printer_status: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="connected">Connected</SelectItem>
                        <SelectItem value="disconnected">Disconnected</SelectItem>
                        <SelectItem value="unknown">Unknown</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">Printer IP Address</label>
                  <Input value={form.printer_ip} onChange={e => setForm({ ...form, printer_ip: e.target.value })} placeholder="192.168.1.60" className="font-mono text-sm" />
                  <p className="text-xs text-gray-400 mt-1">Assigns this lane's receipt printer. Receipts and the cash-drawer kick are sent here through the store's relay on port 9100. Blank = the relay uses the first printer in its list.</p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1 block">Scanner Model</label>
                    <HardwareModelSelect value={form.scanner_model} onChange={v => setForm({ ...form, scanner_model: v })} options={scannerProfiles} placeholder="Select a scanner" />
                  </div>
                  <div><label className="text-sm font-medium text-gray-700 mb-1 block">Scanner Serial</label><Input value={form.scanner_serial} onChange={e => setForm({ ...form, scanner_serial: e.target.value })} className="font-mono text-sm" /></div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1 block">Scanner Status</label>
                    <Select value={form.scanner_status} onValueChange={v => setForm({ ...form, scanner_status: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="connected">Connected</SelectItem>
                        <SelectItem value="disconnected">Disconnected</SelectItem>
                        <SelectItem value="unknown">Unknown</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1 block">Cash Drawer Model</label>
                    <HardwareModelSelect value={form.cash_drawer_model} onChange={v => setForm({ ...form, cash_drawer_model: v })} options={drawerProfiles} placeholder="Select a drawer" />
                  </div>
                  <div><label className="text-sm font-medium text-gray-700 mb-1 block">Cash Drawer Serial</label><Input value={form.cash_drawer_serial} onChange={e => setForm({ ...form, cash_drawer_serial: e.target.value })} className="font-mono text-sm" /></div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1 block">Drawer Status</label>
                    <Select value={form.cash_drawer_status} onValueChange={v => setForm({ ...form, cash_drawer_status: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="connected">Connected</SelectItem>
                        <SelectItem value="disconnected">Disconnected</SelectItem>
                        <SelectItem value="unknown">Unknown</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>
            <PrinterTransportSection form={form} setForm={setForm} />
            <DrawerTransportSection form={form} setForm={setForm} drawerProfiles={drawerProfiles} />
            <PinpadProfileSection form={form} setForm={setForm} />
            <PoleDisplaySection form={form} setForm={setForm} />
            <CustomerMonitorSection form={form} setForm={setForm} />
            {/* Scoped: an SCO lane's attendant station must be a lane in the same store,
                never another store's register. */}
            <SelfCheckoutSection form={form} setForm={setForm} registers={scopedRegisters} />
            <BetaRegisterSection form={form} setForm={setForm} storeOn={betaStores.has(form.store_id)} />
            <HardwareProfileSection form={form} setForm={setForm} keyboardOptions={keyboardOptions} />
            <Button onClick={save} className="w-full bg-blue-600 hover:bg-blue-700">{editing ? "Update" : "Add"} Register</Button>
          </div>
        </DialogContent>
      </Dialog>

      <PXEBootstrapDialog register={pxeRegister} open={!!pxeRegister} onOpenChange={(o) => !o && setPxeRegister(null)} />
    </div>
  );
}