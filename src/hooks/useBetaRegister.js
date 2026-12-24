import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/data";
import { useToast } from "@/components/ui/use-toast";
import useBetaLaneData from "@/hooks/useBetaLaneData";
import usePosCart from "@/hooks/usePosCart";
import usePosParkedSales from "@/hooks/usePosParkedSales";
import usePosSaleCompletion from "@/hooks/usePosSaleCompletion";
import usePosSupervisorOverride from "@/hooks/usePosSupervisorOverride";
import usePosSecurity from "@/hooks/usePosSecurity";
import usePosDiagnostics from "@/hooks/usePosDiagnostics";
import useActionCodeBuffer from "@/hooks/useActionCodeBuffer";
import useFunctionKeyboard from "@/hooks/useFunctionKeyboard";
import useRobberyAlarm from "@/hooks/useRobberyAlarm";
import useDrawerStatus from "@/hooks/useDrawerStatus";
import usePrinterHealth from "@/hooks/usePrinterHealth";
import useOfflineSyncNotice from "@/hooks/useOfflineSyncNotice";
import usePinpadCartMirror from "@/hooks/usePinpadCartMirror";
import usePoleDisplayMirror from "@/hooks/usePoleDisplayMirror";
import useCustomerDisplayMirror from "@/hooks/useCustomerDisplayMirror";
import useScoAttendantLanes from "@/hooks/useScoAttendantLanes";
import { useOfflineMode } from "@/hooks/useOfflineMode";
import { useRegisterHeartbeat } from "@/hooks/useRegisterHeartbeat";
import { usePosAnnouncements } from "@/hooks/usePosAnnouncements";
import { usePosLunchState } from "@/hooks/usePosLunchState";
import { useKeyClick } from "@/hooks/useKeyClick";
import { executeFunctionKeyAction } from "@/lib/posFunctionKeyExec";
import { resolveActionCode, needsOverrideFor } from "@/lib/actionCodeDispatch";
import { verifyOperatorCredentials, SUPERVISOR_ROLES } from "@/lib/operatorAuth";
import { confirmRedemptionOnPinpad } from "@/lib/loyaltyPinpad";
import { forceRelaySync } from "@/lib/relayClient";
import { showTotalDueOnPole } from "@/lib/poleDisplayFlow";
import { showActionStateOnPole, showLoyaltyOnPole, showStateOnPole } from "@/lib/poleStates";
import { printLunchWarningSlip, printLunchLockoutSlip } from "@/lib/lunchSlips";
import { issueScoBadge } from "@/lib/scoBadge";
import { printScoBadgeSlip } from "@/lib/scoBadgeSlip";
import { storeToday } from "@/lib/storeDate";
import useAssociateDiscount from "@/hooks/useAssociateDiscount";

export const OFFLINE_TENDERS = ["cash", "check"];

// Runs a lane for the beta register screen. Every rule lives in the same hooks and
// helpers the standard register uses (cart, tender, sale commit, overrides, action
// codes, logging), so the beta screen only changes how the lane looks.
export default function useBetaRegister() {
  const navigate = useNavigate();
  const { toast, toasts } = useToast();
  const { loading, data, storeInfo, register, registerPaused, setRegisterPaused, remoteLogout, loadData } = useBetaLaneData();
  const { products, functionKeys, actionCodes, discounts, keyboardSlots, storeConfig, categoryLabels } = data;
  const registerId = sessionStorage.getItem("pos_register_num") || "REG-001";
  const storeId = sessionStorage.getItem("pos_store_id") || "";

  const [operator, setOperator] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [posMode, setPosMode] = useState("sale");
  const [sidePreview, setSidePreview] = useState(null);
  const [switchGuard, setSwitchGuard] = useState(null);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [keyInOpen, setKeyInOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [actionCodeOpen, setActionCodeOpen] = useState(false);
  const [priceCheckOpen, setPriceCheckOpen] = useState(false);
  const [csmApproval, setCsmApproval] = useState(null);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [readingOpen, setReadingOpen] = useState(false);
  const [percentOpen, setPercentOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [voidCashOpen, setVoidCashOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [tenderKeyRequest, setTenderKeyRequest] = useState(null);
  const [qtyDialog, setQtyDialog] = useState(false);
  const [qtyValue, setQtyValue] = useState("1");
  const [priceOverrideActive, setPriceOverrideActive] = useState(false);
  const [priceEditSku, setPriceEditSku] = useState(null);
  const [priceEditValue, setPriceEditValue] = useState("");
  const [supOverrideDialog, setSupOverrideDialog] = useState(false);
  const [supOverridePin, setSupOverridePin] = useState("");
  const [supOverrideError, setSupOverrideError] = useState("");
  const [supOverrideUserId, setSupOverrideUserId] = useState("");
  const [pendingFunctionKey, setPendingFunctionKey] = useState(null);
  const [sodModal, setSODModal] = useState(false);
  const [cashMgmtDialog, setCashMgmtDialog] = useState(false);
  const [exportCashDialog, setExportCashDialog] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  const [lastReceipt, setLastReceipt] = useState(null);
  const [pauseUnlockId, setPauseUnlockId] = useState("");
  const [pauseUnlockPin, setPauseUnlockPin] = useState("");
  const [pauseUnlockError, setPauseUnlockError] = useState("");
  const [remoteLogoutDialog, setRemoteLogoutDialog] = useState(false);
  const [trainingMode, setTrainingMode] = useState(false);
  const [trainingLocked, setTrainingLocked] = useState(false);
  const [taxExemptDialog, setTaxExemptDialog] = useState(false);
  const [taxExemptAppliedId, setTaxExemptAppliedId] = useState("");
  const [taxExemptProfile, setTaxExemptProfile] = useState(null);
  const [loyaltyMember, setLoyaltyMember] = useState(null);
  const [loyaltyAppliedAmount, setLoyaltyAppliedAmount] = useState(0);
  const [rewardsConfirmedOnPinpad, setRewardsConfirmedOnPinpad] = useState(false);
  const [loyaltyLookupOpen, setLoyaltyLookupOpen] = useState(false);
  const [loyaltySignupOpen, setLoyaltySignupOpen] = useState(false);
  const [idVerify, setIdVerify] = useState(null);
  const [serialCapture, setSerialCapture] = useState(null);
  const [newsOpen, setNewsOpen] = useState(false);
  const [lunchDialogOpen, setLunchDialogOpen] = useState(false);
  const [lunchOverrideId, setLunchOverrideId] = useState("");
  const [lunchOverridePin, setLunchOverridePin] = useState("");
  const [lunchOverrideError, setLunchOverrideError] = useState("");
  const [lunchOverrideApplied, setLunchOverrideApplied] = useState(false);
  const [relaySyncing, setRelaySyncing] = useState(false);
  const panelLookupRef = useRef(null);
  const registerPanelLookup = React.useCallback((fn) => { panelLookupRef.current = fn; }, []);

  const registerFeatures = {
    feature_returns: !!register?.feature_returns,
    feature_customer_service: !!register?.feature_customer_service,
    feature_exchange: !!register?.feature_exchange,
    feature_attendant: !!register?.feature_attendant,
  };
  const customerMonitor = !!register?.customer_monitor_enabled;
  const softKeyboardDisabled = !!register?.soft_keyboard_disabled;
  const pinpadConfig = useMemo(() => ({
    pinpad_model: register?.pinpad_model || "", pinpad_ip: register?.pinpad_ip || "", customer_monitor: customerMonitor,
  }), [register?.pinpad_model, register?.pinpad_ip, customerMonitor]);
  const poleConfig = useMemo(() => ({
    pole_display_model: register?.pole_display_model || "", pole_display_ip: register?.pole_display_ip || "", printer_ip: register?.printer_ip || "",
  }), [register?.pole_display_model, register?.pole_display_ip, register?.printer_ip]);

  const { isOffline, pendingCount, catalogStale, relayPresent, lastSyncAt, refresh: refreshConnectivity } = useOfflineMode();
  useOfflineSyncNotice(pendingCount, isOffline, toast);
  useKeyClick();

  const {
    cart, setCart, addToCart, addByCode, commitAddToCart, captureSerialForAdd,
    removeFromCart, updateQty, lastScanItem, undoLastScan, subtotal, tax, total,
  } = usePosCart({ products, discounts, taxExemptAppliedId, operator, toast, setIdVerify, setSerialCapture, closeItemList: () => {} });

  const drawerStatus = useDrawerStatus({ enabled: !!operator });
  const drawerHold = () => drawerStatus.open;
  const printerHealth = usePrinterHealth({ enabled: !!operator });
  useRegisterHeartbeat({ operator, registerId, offline: isOffline, drawerState: drawerStatus.state, printerHealth: printerHealth.health });

  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const newsAnnouncements = usePosAnnouncements();
  const { todayShift, lunchState } = usePosLunchState(operator, currentTime);

  const writeLog = (eventType, detail, extra = {}) => {
    const op = operator || JSON.parse(sessionStorage.getItem("pos_operator") || "{}");
    base44.entities.RegisterLog.create({
      event_type: eventType,
      operator_id: op.operator_id || "",
      operator_name: op.full_name || "",
      operator_role: op.role || "",
      register_id: registerId,
      detail,
      ...extra,
    });
  };

  useEffect(() => {
    const raw = sessionStorage.getItem("pos_operator");
    if (!raw) { navigate("/beta"); return; }
    // The beta is off for this lane: switched off in Admin > Registers, or not switched
    // on for its store by HQ.
    if (sessionStorage.getItem("pos_beta_mode") === "off") { navigate("/pos/register", { replace: true }); return; }
    const op = JSON.parse(raw);
    setOperator(op);
    if (!sessionStorage.getItem("pos_shift_start")) sessionStorage.setItem("pos_shift_start", new Date().toISOString());
    if (op.role === "technician") { setTrainingMode(true); setTrainingLocked(true); }
    base44.entities.RegisterLog.create({
      event_type: "login",
      operator_id: op.operator_id || "",
      operator_name: op.full_name || "",
      operator_role: op.role || "",
      register_id: registerId,
      detail: `${op.full_name} logged into ${registerId} (beta register)`,
    });
    loadData();
    if (op.role !== "technician") {
      base44.entities.SODProtocol.filter({ protocol_date: storeToday(), register_id: registerId, status: "completed" })
        .then(done => { if (done.length === 0) setSODModal(true); });
    }
  }, []);

  const handleIDVerified = () => {
    const p = idVerify?.product;
    const age = idVerify?.age;
    setIdVerify(null);
    if (p?.verify_only) {
      writeLog("override", `Standalone ID check passed (${age}+) by ${operator?.full_name || "operator"}`);
      toast({ title: "ID Verified", description: `Customer confirmed ${age} or over.` });
      return;
    }
    if (!p) return;
    if (p.serialized) captureSerialForAdd(p);
    else commitAddToCart(p);
    writeLog("override", `ID verified (${age}+) for ${p.name}`);
  };

  const amountDue = Math.max(0, total - loyaltyAppliedAmount);

  // Associate discount: the associate keys their own ID and PIN, then qualifying items
  // are marked down as they are rung.
  const associateDiscount = useAssociateDiscount({ cart, setCart, products, operator, isOffline, writeLog, toast });

  const {
    applyPercentOff, transferSaleOut, retrieveTransfer,
    suspendTransaction, resumeSuspended, handleCashVoid, printReading,
  } = usePosParkedSales({
    cart, setCart, operator, subtotal, tax, total, trainingMode,
    taxExemptAppliedId, setTaxExemptAppliedId, setTaxExemptProfile,
    loyaltyMember, setLoyaltyMember, setLoyaltyAppliedAmount,
    setPercentOpen, setTransferOpen, setResumeOpen, setVoidCashOpen, setReadingOpen,
    writeLog, toast, loadData,
  });

  const scoOversight = useScoAttendantLanes(registerFeatures.feature_attendant ? registerId : "");
  const scoPendingRef = useRef(0);
  useEffect(() => {
    if (scoOversight.pending > scoPendingRef.current) {
      const req = scoOversight.requests[0];
      toast({ title: "Self-Checkout Needs Help", description: `${req?.register_id || "A lane"} is locked. Open Self-checkout lanes from More.`, variant: "destructive" });
    }
    scoPendingRef.current = scoOversight.pending;
  }, [scoOversight.pending]);

  const {
    robberyDialog, setRobberyDialog, calculatedRobberyAmount, setCalculatedRobberyAmount,
    robberyLoading, requestCSM, calculateStolenAmount, confirmRobbery,
  } = usePosSecurity({ operator, setRegisterPaused, setHelpMenuOpen: setMenuOpen, writeLog, toast });

  useRobberyAlarm({
    onTrigger: calculateStolenAmount,
    enabled: !!operator && operator.role !== "technician" && !robberyDialog && !robberyLoading,
  });

  const diag = usePosDiagnostics({ posMode, setPosMode, setSidePreview, setTrainingMode, writeLog, toast });
  const { diagnosticsMode, requestDiagnostics, setTrainingModeDialog } = diag;

  const pinpadContext = usePinpadCartMirror({ pinpadConfig, registerId, cart, subtotal, tax, total });
  const poleContext = usePoleDisplayMirror({
    poleConfig, registerId, storeId,
    storeName: storeInfo?.store_name || storeConfig?.store_name || "",
    cart, total,
  });
  useCustomerDisplayMirror({ enabled: customerMonitor, registerId, storeId, cart, subtotal, tax, total, trainingMode, lastReceipt });

  const sale = usePosSaleCompletion({
    cart, setCart, products, operator, subtotal, tax, total, amountDue,
    storeConfig, trainingMode, isOffline, offlineTenders: OFFLINE_TENDERS, refreshConnectivity,
    taxExemptAppliedId, setTaxExemptAppliedId, taxExemptProfile,
    loyaltyMember, setLoyaltyMember, loyaltyAppliedAmount, setLoyaltyAppliedAmount,
    paymentOpen, setPaymentOpen, setReceiptData, setLastReceipt,
    rewardsConfirmedOnPinpad, setRewardsConfirmedOnPinpad,
    poleContext, pinpadContext, writeLog, toast, loadData,
    associateDiscount: associateDiscount.applied,
  });

  useEffect(() => { if (cashMgmtDialog) showStateOnPole(poleContext, "CASH COUNT", "PLEASE WAIT"); }, [cashMgmtDialog]);
  useEffect(() => { if (paymentOpen && cart.length > 0) showTotalDueOnPole(poleContext, amountDue); }, [paymentOpen]);

  const generateScoBadge = async () => {
    if (!operator) return;
    try {
      const badge = await issueScoBadge({ operator, shift: todayShift, storeId, registerId });
      await printScoBadgeSlip(badge, operator);
      writeLog("override", `Self-checkout attendant badge issued — ${badge.badge_code}, expires ${new Date(badge.expires_at).toLocaleString()}`);
      toast({ title: "Badge Printed", description: `Expires ${new Date(badge.expires_at).toLocaleTimeString()} — any earlier badge is now void.` });
    } catch (e) {
      toast({ title: "Badge Failed", description: "The self-checkout badge could not be printed.", variant: "destructive" });
    }
  };

  const executeFunctionKey = (fkey) => {
    showActionStateOnPole(poleContext, fkey.action);
    return executeFunctionKeyAction(fkey, {
      cart, setCart, removeFromCart, writeLog, toast, operator,
      paymentOpen, setPaymentOpen, setTenderKeyRequest, isOffline, offlineTenders: OFFLINE_TENDERS,
      setTaxExemptAppliedId, setTaxExemptProfile, setLoyaltyMember, setLoyaltyAppliedAmount,
      setVoidCashOpen, setQtyDialog, setCashMgmtDialog,
      lastReceipt, setReceiptData, setTaxExemptDialog,
      applyPercentOff, setPercentOpen, transferSaleOut, setTransferOpen,
      setIdVerify, priceOverrideActive, setPriceOverrideActive, setPriceCheckOpen,
      setItemListOpen: setLookupOpen, setLoyaltyLookupOpen, setExportCashDialog, requestCSM,
      setReadingOpen, pinpadContext, calculateStolenAmount,
      diagnosticsMode, trainingMode, trainingLocked, setTrainingMode, setTrainingModeDialog,
      requestDiagnostics, setPosMode, setSidePreview, registerFeatures,
      suspendTransaction, setResumeOpen, generateScoBadge,
      openAssociateDiscount: associateDiscount.openPrompt, associateDiscountOn: !!associateDiscount.applied,
    });
  };

  const {
    remoteRequestSent, remoteResultDialog, setRemoteResultDialog,
    handleSupOverrideSubmit, cancelRemoteOverride, sendRemoteOverrideRequest,
  } = usePosSupervisorOverride({
    operator, pendingFunctionKey, setPendingFunctionKey,
    setSupOverrideDialog, supOverrideUserId, setSupOverrideUserId,
    supOverridePin, setSupOverridePin, setSupOverrideError,
    setCsmApproval, executeFunctionKey, writeLog, toast,
  });

  const askSupervisor = (fkey) => {
    setPendingFunctionKey(fkey);
    setSupOverridePin(""); setSupOverrideError(""); setSupOverrideDialog(true);
  };

  const endCsmApproval = (how) => {
    if (csmApproval) {
      writeLog("override", `CSM key approval ended ${how} — was authorized by ${csmApproval.name}`, {
        override_operator_id: csmApproval.operator_id,
        override_operator_name: csmApproval.name,
        override_action: "End CSM Key Approval",
      });
    }
    setCsmApproval(null);
  };

  const handleActionCode = (entered) => {
    const match = resolveActionCode(actionCodes, entered, storeId);
    if (!match || match.status === "inactive") {
      toast({ title: `Action Code ${entered}`, description: "Action code not supported on this system.", variant: "destructive" });
      writeLog("override", `Unsupported action code entered: ${entered}`);
      return;
    }
    if (match.status === "placeholder") {
      toast({ title: match.label, description: "Coming soon — this function is not available yet." });
      return;
    }
    setActionCodeOpen(false);
    const asKey = { label: `${match.label} (AC ${match.code})`, action: match.action, action_param: match.action_param || "", requires_role: match.requires_role || "none" };
    writeLog("override", `Action code ${match.code} entered — ${match.label}`);
    if (match.action === "csm_approval") {
      if (csmApproval) {
        endCsmApproval("by operator");
        toast({ title: "CSM Approval Ended", description: "The lane is back to normal authorization." });
        return;
      }
      askSupervisor({ ...asKey, action: "csm_approval", requires_role: "csm" });
      return;
    }
    if (match.action === "supervisor_override") { askSupervisor({ ...asKey, action: "none", requires_role: "csm" }); return; }
    if (needsOverrideFor(asKey.requires_role, operator?.role, !!csmApproval)) { askSupervisor(asKey); return; }
    executeFunctionKey(asKey);
  };

  const handleFunctionKey = (fkey) => {
    const effectiveRole = fkey.requires_role || (fkey.requires_supervisor ? "csm" : "none");
    const needsOverride = needsOverrideFor(effectiveRole, operator?.role, !!csmApproval);
    if (!needsOverride && csmApproval && effectiveRole === "csm") {
      writeLog("override", `"${fkey.label}" run by ${operator?.full_name || "operator"} under CSM key approval by ${csmApproval.name}`, {
        override_operator_id: csmApproval.operator_id,
        override_operator_name: csmApproval.name,
        override_action: fkey.label,
        maker_checker: true,
      });
    }
    if (needsOverride) { askSupervisor(fkey); return; }
    executeFunctionKey(fkey);
  };

  // An on-screen beta button carries the role set on the store's own key for that
  // action, or on its action code when there is no key, so it is gated the same way.
  const gateFor = (action, param = "") => {
    // Cancelling the sale in progress is stored under either of two key names.
    const names = action === "void_transaction" ? ["void_transaction", "abort_transaction"] : [action];
    const key = functionKeys.find(k => names.includes(k.action));
    if (key) return key.requires_role || (key.requires_supervisor ? "csm" : "none");
    // A store's own mapping wins over the chain default, as it does when the code is keyed.
    const matches = actionCodes.filter(c => c.status === "active" && names.includes(c.action) && (c.action_param || "") === param);
    const code = matches.find(c => c.store_id && c.store_id === storeId) || matches.find(c => !c.store_id) || matches[0];
    return code?.requires_role || "none";
  };
  const runAction = (action, label, param = "") =>
    handleFunctionKey({ label, action, action_param: param, requires_role: gateFor(action, param) });

  const { buffer: actionCodeBuffer } = useActionCodeBuffer({
    onDispatch: handleActionCode,
    onOpenPad: () => setActionCodeOpen(true),
    onEnter: (code) => {
      if (drawerHold()) return;
      if (posMode === "sale") { addByCode(code); return; }
      panelLookupRef.current?.(code);
    },
    enabled: ["sale", "returns", "exchange"].includes(posMode) && !actionCodeOpen && !paymentOpen && !supOverrideDialog && !keyInOpen,
  });

  const latestMessage = toasts.find(t => t.open !== false) || null;
  useEffect(() => {
    document.body.classList.toggle("pos-inline-toasts", posMode !== "diagnostics");
    return () => document.body.classList.remove("pos-inline-toasts");
  }, [posMode]);

  useFunctionKeyboard({
    slots: keyboardSlots, functionKeys, onFunctionKey: handleFunctionKey,
    enabled: !supOverrideDialog && !actionCodeOpen && !registerPaused,
  });

  const openPriceEdit = (sku) => {
    const item = cart.find(i => i.sku === sku);
    if (!item) return;
    setPriceEditSku(sku);
    setPriceEditValue(String(item.price));
  };

  const applyPriceEdit = () => {
    const p = parseFloat(priceEditValue);
    const item = cart.find(i => i.sku === priceEditSku);
    if (priceEditSku && item && !isNaN(p) && p >= 0) {
      setCart(prev => prev.map(i => i.sku === priceEditSku ? { ...i, price: p, total: +(p * i.qty).toFixed(2), discount_type: undefined, original_price: undefined, discount_percentage: undefined } : i));
      writeLog("override", `Price override — ${item.name}: $${p.toFixed(2)}`);
    }
    setPriceEditSku(null);
    setPriceEditValue("");
  };

  const applyQty = () => {
    const q = parseInt(qtyValue);
    if (q > 0 && cart.length > 0) {
      const last = cart[cart.length - 1];
      setCart(prev => prev.map(i => i.sku === last.sku ? { ...i, qty: q, total: q * i.price } : i));
    }
    setQtyDialog(false); setQtyValue("1");
  };

  const applyPriceMatch = (sku, matched) => {
    setCart(prev => prev.map(i => i.sku === sku
      ? { ...i, price: matched, total: +(matched * i.qty).toFixed(2), original_price: i.original_price ?? i.price, discount_type: "price_match" }
      : i));
  };

  const laneCheckContext = {
    ...pinpadContext,
    store_name: storeConfig?.store_name || storeInfo?.store_name,
    store_number: storeInfo?.store_number || storeId,
    store_id: storeId,
    register_id: registerId,
    operator_id: operator?.operator_id || "",
    operator_name: operator?.full_name || "",
    operator_pin: operator?.operator_id || "",
    training_mode: trainingMode,
  };

  const handlePauseUnlock = async () => {
    setPauseUnlockError("");
    const res = await verifyOperatorCredentials(pauseUnlockId, pauseUnlockPin, { roles: SUPERVISOR_ROLES });
    if (!res.ok) { setPauseUnlockError(res.error); return; }
    const regs = await base44.entities.Register.filter({ register_id: registerId });
    if (regs.length === 0) return;
    await base44.entities.Register.update(regs[0].id, { paused: false });
    setRegisterPaused(false);
    setPauseUnlockId(""); setPauseUnlockPin("");
    toast({ title: "Register Unlocked", description: `${res.operator.full_name} unpaused the register` });
  };

  const handleUpdateFeatures = async (features) => {
    try {
      const regs = await base44.entities.Register.filter({ register_id: registerId });
      if (regs.length === 0) return;
      await base44.entities.Register.update(regs[0].id, features);
      writeLog("register_change", `Technician updated register features: ${Object.entries(features).map(([k, v]) => `${k}=${v}`).join(", ")}`);
      toast({ title: "Register Updated", description: "Feature configuration saved" });
      loadData();
    } catch (e) {
      toast({ title: "Error", description: "Failed to update register", variant: "destructive" });
    }
  };

  const confirmTaxExempt = (profile) => {
    setCart(prev => prev.map(i => ({ ...i, tax_rate: 0 })));
    setTaxExemptAppliedId(profile.tax_exempt_id);
    setTaxExemptProfile(profile);
    writeLog("override", `Tax exempt applied — ${profile.name} (${profile.tax_exempt_id})`);
    toast({ title: "Tax Exempt Applied", description: `${profile.name} — tax removed from sale` });
    setTaxExemptDialog(false);
  };

  const applyLoyalty = async (member, applyRewards) => {
    let amt = applyRewards ? Math.min(member.rewards_balance || 0, total) : 0;
    let confirmed = false;
    if (amt > 0) {
      const out = await confirmRedemptionOnPinpad(pinpadContext, amt);
      if (out.asked && !out.approved) {
        amt = 0;
        toast({ title: "Rewards Declined", description: "The customer declined the redemption on the pinpad — loyalty linked without rewards." });
      } else {
        confirmed = out.asked;
      }
    }
    setLoyaltyMember(member);
    setLoyaltyAppliedAmount(amt);
    setRewardsConfirmedOnPinpad(confirmed);
    showLoyaltyOnPole(poleContext, member);
    writeLog("override", `Loyalty linked — ${member.name} (${member.loyalty_id})${amt > 0 ? ` · -$${amt.toFixed(2)} rewards` : ""}`);
    toast({ title: amt > 0 ? "Rewards Applied" : "Loyalty Member Linked", description: `${member.name} — ${member.loyalty_id}${amt > 0 ? ` (-$${amt.toFixed(2)})` : ""}` });
  };

  // The CSM key turns itself off as soon as a sale completes.
  useEffect(() => {
    if (lastReceipt && csmApproval) endCsmApproval("automatically on sale completion");
  }, [lastReceipt?.transactionId]);

  useEffect(() => {
    if (remoteLogout.requested && cart.length === 0) setRemoteLogoutDialog(true);
  }, [remoteLogout.requested, cart.length]);

  const logout = () => {
    writeLog("logout", `${operator?.full_name} logged out of ${registerId}`);
    sessionStorage.removeItem("pos_operator");
    navigate("/beta");
  };

  const handleRemoteLogoutAck = async () => {
    try {
      const regs = await base44.entities.Register.filter({ register_id: registerId });
      if (regs.length > 0) await base44.entities.Register.update(regs[0].id, { remote_logout_requested: false, remote_logout_requested_at: null, remote_logout_reason: "" });
    } catch (e) {
      console.error("Error clearing remote logout flag:", e);
    }
    setRemoteLogoutDialog(false);
    logout();
  };

  const handleLunchOverride = async () => {
    setLunchOverrideError("");
    try {
      const res = await verifyOperatorCredentials(lunchOverrideId, lunchOverridePin, { roles: SUPERVISOR_ROLES });
      if (!res.ok) { setLunchOverrideError(res.error); return; }
      const sup = res.operator;
      writeLog("override", `Lunch lockout override — scheduled lunch ${todayShift?.lunch_start} passed; authorized by ${sup.full_name} to continue working.`, {
        override_operator_id: sup.operator_id,
        override_operator_name: sup.full_name,
        override_action: "Lunch Lockout Override",
      });
      setLunchOverrideApplied(true);
      setLunchOverrideId(""); setLunchOverridePin("");
      toast({ title: "Override Granted", description: `${sup.full_name} authorized continued work` });
    } catch (e) {
      setLunchOverrideError("Override failed — try again");
    }
  };

  useEffect(() => { if (lunchState?.past) setLunchDialogOpen(false); }, [lunchState?.past]);
  useEffect(() => {
    if (lunchState?.upcoming && operator && todayShift) printLunchWarningSlip(operator, todayShift).catch(() => {});
  }, [lunchState?.upcoming, operator?.operator_id, todayShift?.id]);
  useEffect(() => {
    if (lunchState?.past && !lunchOverrideApplied && operator && todayShift) printLunchLockoutSlip(operator, todayShift).catch(() => {});
  }, [lunchState?.past, lunchOverrideApplied, operator?.operator_id, todayShift?.id]);

  const retryRelaySync = async () => {
    setRelaySyncing(true);
    try {
      await forceRelaySync();
      await refreshConnectivity();
      loadData();
    } catch (e) {
      toast({ title: "Still Offline", description: "The relay could not reach the cloud.", variant: "destructive" });
    }
    setRelaySyncing(false);
  };

  // Leaving a mode with work in progress asks first, as the standard register does.
  const selectMode = (id) => {
    if (id === posMode) return;
    const hasActive =
      (["sale", "cs"].includes(posMode) && cart.length > 0) ||
      (posMode === "returns" && sidePreview?.items?.length > 0) ||
      (posMode === "exchange" && sidePreview && (sidePreview.returnedItems?.length > 0 || sidePreview.replaceCart?.length > 0));
    if (hasActive) setSwitchGuard({ targetMode: id });
    else { setPosMode(id); setSidePreview(null); }
  };

  const toggleTraining = () => {
    setMenuOpen(false);
    if (diagnosticsMode) { toast({ title: "Training Mode Locked", description: "Use Exit Diagnostics to return to normal operations" }); return; }
    if (trainingLocked) { toast({ title: "Training Mode Locked", description: "Technician sessions are locked in Training Mode" }); return; }
    if (trainingMode) { setTrainingMode(false); toast({ title: "Training Mode Disabled", description: "Normal operations resumed" }); }
    else setTrainingModeDialog(true);
  };

  const addItem = (p) => { if (!drawerHold()) addToCart(p); };
  const keyInItem = (code) => { if (!drawerHold()) addByCode(code); };
  const pay = () => { if (!drawerHold() && cart.length > 0) setPaymentOpen(true); };
  const undoScan = () => {
    const it = undoLastScan();
    if (it) writeLog("void", `Undo last scan — ${it.name} (${it.sku}) $${Number(it.price).toFixed(2)}`);
  };

  return {
    ...sale, ...diag,
    loading, operator, registerId, storeId, currentTime, toast, loadData, writeLog,
    products, functionKeys, actionCodes, categoryLabels, storeConfig, storeInfo, registerFeatures, softKeyboardDisabled,
    handleFunctionKey, diagnosticsMode,
    registerPaused, remoteLogout, isOffline, pendingCount, catalogStale, relayPresent, lastSyncAt, relaySyncing, retryRelaySync,
    cart, setCart, subtotal, tax, total, amountDue, updateQty, removeFromCart, lastScanItem, undoScan, addItem, keyInItem, pay,
    posMode, setPosMode, sidePreview, setSidePreview, switchGuard, setSwitchGuard, selectMode, registerPanelLookup,
    lookupOpen, setLookupOpen, keyInOpen, setKeyInOpen, menuOpen, setMenuOpen,
    actionCodeOpen, setActionCodeOpen, handleActionCode, runAction, actionCodeBuffer, latestMessage,
    priceCheckOpen, setPriceCheckOpen, resumeOpen, setResumeOpen, resumeSuspended,
    readingOpen, setReadingOpen, printReading, percentOpen, setPercentOpen, applyPercentOff,
    transferOpen, setTransferOpen, retrieveTransfer, voidCashOpen, setVoidCashOpen, handleCashVoid,
    paymentOpen, setPaymentOpen, tenderKeyRequest, setTenderKeyRequest,
    qtyDialog, setQtyDialog, qtyValue, setQtyValue, applyQty,
    priceOverrideActive, priceEditSku, setPriceEditSku, priceEditValue, setPriceEditValue, openPriceEdit, applyPriceEdit, applyPriceMatch,
    supOverrideDialog, setSupOverrideDialog, supOverridePin, setSupOverridePin, supOverrideError, setSupOverrideError,
    supOverrideUserId, setSupOverrideUserId, pendingFunctionKey, setPendingFunctionKey,
    handleSupOverrideSubmit, sendRemoteOverrideRequest, cancelRemoteOverride, remoteRequestSent, remoteResultDialog, setRemoteResultDialog,
    csmApproval, endCsmApproval,
    sodModal, setSODModal, cashMgmtDialog, setCashMgmtDialog, exportCashDialog, setExportCashDialog,
    receiptData, setReceiptData, lastReceipt,
    pauseUnlockId, setPauseUnlockId, pauseUnlockPin, setPauseUnlockPin, pauseUnlockError, handlePauseUnlock,
    remoteLogoutDialog, handleRemoteLogoutAck, logout,
    trainingMode, trainingLocked, toggleTraining,
    taxExemptDialog, setTaxExemptDialog, taxExemptAppliedId, taxExemptProfile, setTaxExemptProfile, confirmTaxExempt,
    loyaltyMember, setLoyaltyMember, loyaltyAppliedAmount, setLoyaltyAppliedAmount, applyLoyalty,
    loyaltyLookupOpen, setLoyaltyLookupOpen, loyaltySignupOpen, setLoyaltySignupOpen,
    idVerify, setIdVerify, handleIDVerified, serialCapture, setSerialCapture,
    newsOpen, setNewsOpen, newsAnnouncements,
    todayShift, lunchState, lunchDialogOpen, setLunchDialogOpen, lunchOverrideId, setLunchOverrideId,
    lunchOverridePin, setLunchOverridePin, lunchOverrideError, lunchOverrideApplied, handleLunchOverride,
    robberyDialog, setRobberyDialog, calculatedRobberyAmount, setCalculatedRobberyAmount, robberyLoading,
    requestCSM, calculateStolenAmount, confirmRobbery, generateScoBadge,
    drawerOpen: drawerStatus.open, printerAlert: printerHealth.alert,
    scoPending: scoOversight.pending, pinpadContext, poleContext, laneCheckContext, handleUpdateFeatures,
    associateDiscount,
  };
}