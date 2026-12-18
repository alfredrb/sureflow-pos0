import React from "react";
import { FileX, ShieldCheck, ArrowLeft, Search, Trash2, Ban, AlertTriangle, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import POSSerialVerifyDialog from "@/components/pos/POSSerialVerifyDialog";
import useNoReceiptReturn from "@/hooks/useNoReceiptReturn";

// Standard register no-receipt return. The rules live in useNoReceiptReturn, which
// the beta register's no-receipt screen shares.
export default function POSNoReceiptReturn(props) {
  const { onPreviewChange, onBack } = props;
  const {
    cfg, isManager, needsCustomerId, THEME, managerAuth, managerPin, setManagerPin, managerError, authorizing,
    customerId, setCustomerId, customerVerified, setCustomerVerified, blocked, setBlocked, blockReason, setBlockReason,
    posWarn, setPosWarn, returnItems, setReturnItems, itemSearch, setItemSearch, processing, serialVerify, setSerialVerify,
    authorizeManager, lookupCustomer, matchedProducts, addItem, verifyInventorySerial, onSerialVerified,
    setQty, readyForItems, removeItem, subtotal, tax, total, processRefund,
  } = useNoReceiptReturn(props);

  return (
    <div className="flex-1 flex flex-col p-4 gap-3 overflow-hidden">
      <div className="flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          {isManager ? <ShieldCheck className={`w-4 h-4 ${THEME.icon}`} /> : <FileX className={`w-4 h-4 ${THEME.icon}`} />}
          <p className={`${THEME.text} text-xs uppercase tracking-widest font-bold`}>{cfg.title}</p>
        </div>
        <button onClick={onBack} className="text-blue-300/50 hover:text-blue-300 text-[10px] uppercase tracking-wider flex items-center gap-1"><ArrowLeft className="w-3 h-3" /> Receipt Return</button>
      </div>

      {isManager && !managerAuth && (
        <div className={`bg-[#111638] rounded-xl border ${THEME.border} p-4 space-y-3 flex-shrink-0`}>
          <p className={`${THEME.label} text-xs`}>
            A {cfg.authRole === "manager" ? "Manager" : "CSM or Manager"} PIN is required to process a {cfg.title}.
            {!needsCustomerId && " No customer ID will be captured for this return."}
          </p>
          <Input type="password" placeholder={cfg.authRole === "manager" ? "Manager PIN" : "CSM / Manager PIN"} value={managerPin} onChange={e => setManagerPin(e.target.value)} onKeyDown={e => e.key === "Enter" && authorizeManager()} className={`bg-[#0a0e27] ${THEME.input} text-white text-center text-lg tracking-widest`} autoFocus />
          {managerError && <p className="text-red-400 text-xs text-center">{managerError}</p>}
          <Button onClick={authorizeManager} disabled={authorizing || !managerPin} className={`w-full ${THEME.btn}`}>{authorizing ? "Authorizing..." : "Authorize"}</Button>
        </div>
      )}

      {needsCustomerId && (!isManager || managerAuth) && !customerVerified && !blocked && (
        <div className={`bg-[#111638] rounded-xl border ${THEME.border} p-4 space-y-3 flex-shrink-0`}>
          <label className={`${THEME.label} text-[10px] uppercase tracking-wider block`}>Customer ID *</label>
          <Input value={customerId} onChange={e => setCustomerId(e.target.value)} onKeyDown={e => e.key === "Enter" && lookupCustomer()} placeholder="Enter customer ID number" className="bg-[#0a0e27] border-white/10 text-white font-mono" autoFocus />
          <Button onClick={lookupCustomer} disabled={!customerId.trim()} className={`w-full ${THEME.btn}`}>Continue</Button>
          {isManager && managerAuth && <p className={`${THEME.label} text-[10px] text-center`}>Authorized by {managerAuth.full_name}</p>}
        </div>
      )}

      {blocked && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
          <div className="w-14 h-14 bg-red-500/20 rounded-full flex items-center justify-center"><Ban className="w-7 h-7 text-red-400" /></div>
          <h2 className="text-white font-bold text-lg">Customer Blocked</h2>
          <p className="text-red-300/70 text-sm max-w-xs">Customer ID <span className="font-mono font-bold text-red-300">{customerId}</span> {blockReason || "is disabled from making no-receipt returns."} A denial receipt has been printed. See a manager.</p>
          <div className="flex gap-2">
            <Button onClick={() => { setBlocked(false); setCustomerId(""); setBlockReason(""); }} variant="outline" className="border-blue-500/20 text-blue-300 hover:bg-blue-500/10 text-xs">New Customer</Button>
            <Button onClick={onBack} variant="outline" className="border-blue-500/20 text-blue-300 hover:bg-blue-500/10 text-xs">Back to Returns</Button>
          </div>
        </div>
      )}

      {readyForItems && (
        <>
          <div className={`bg-[#111638] rounded-xl border ${THEME.border} p-3 flex-shrink-0`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`${THEME.label} text-[10px] uppercase tracking-wider`}>{needsCustomerId ? "Customer ID" : "Customer ID Not Required"}</p>
                <p className="text-white font-mono font-bold">{needsCustomerId ? customerId : "— NO ID —"}</p>
              </div>
              {needsCustomerId && (
                <button onClick={() => { setCustomerVerified(false); setCustomerId(""); setReturnItems([]); onPreviewChange(null); setPosWarn(""); }} className="text-blue-300/50 hover:text-blue-300 text-[10px] uppercase tracking-wider">Change</button>
              )}
              {!needsCustomerId && managerAuth && (
                <p className={`${THEME.label} text-[10px]`}>Authorized by {managerAuth.full_name}</p>
              )}
            </div>
          </div>

          {posWarn && (
            <div className="bg-amber-500/10 border border-amber-500/40 rounded-xl p-3 flex items-start gap-2 flex-shrink-0">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <p className="text-amber-300 text-xs font-medium">{posWarn}</p>
            </div>
          )}

          <div className="bg-[#111638] rounded-xl border border-blue-500/10 p-3 space-y-2 flex-shrink-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-blue-300/30" />
              <Input value={itemSearch} onChange={e => setItemSearch(e.target.value)} placeholder="Search items to return..." className="bg-[#0a0e27] border-blue-500/10 text-white pl-8" />
            </div>
            {matchedProducts.length > 0 && (
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {matchedProducts.map(p => (
                  <button key={p.sku} onClick={() => addItem(p)} className="w-full flex items-center justify-between bg-[#0a0e27] hover:bg-[#161d50] border border-blue-500/10 rounded-lg px-2 py-1.5 text-left">
                    <span className="text-white text-xs truncate">{p.name}</span>
                    <span className="text-blue-300/50 text-[10px] font-mono">${p.price.toFixed(2)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto bg-[#111638] rounded-xl border border-blue-500/10 p-3 space-y-2">
            {returnItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-blue-300/20 gap-2">
                <FileX className="w-8 h-8" />
                <p className="text-xs">Search and add items to return</p>
              </div>
            ) : returnItems.map(i => (
              <div key={i.serial || i.sku} className="flex items-center gap-2 bg-[#0a0e27] rounded-lg p-2 border border-blue-500/10">
                <div className="flex-1 min-w-0">
                  <p className="text-white text-xs truncate flex items-center gap-1">{i.name}{i.serialized && <ScanLine className="w-3 h-3 text-indigo-400 flex-shrink-0" />}</p>
                  <p className="text-blue-300/40 text-[10px]">${i.price.toFixed(2)} ea{i.serial && <span className="text-indigo-400 font-mono ml-1">SN: {i.serial}</span>}</p>
                </div>
                <div className="flex items-center gap-1">
                  {!i.serialized && <button onClick={() => setQty(i.sku, i.qty - 1)} className="w-5 h-5 rounded bg-fuchsia-600/30 text-fuchsia-300 text-xs">−</button>}
                  <span className="text-white text-xs w-5 text-center">{i.qty}</span>
                  {!i.serialized && <button onClick={() => setQty(i.sku, i.qty + 1)} className="w-5 h-5 rounded bg-fuchsia-600/30 text-fuchsia-300 text-xs">+</button>}
                </div>
                <p className="text-fuchsia-300 text-xs font-semibold w-14 text-right">${i.total.toFixed(2)}</p>
                <button onClick={() => removeItem(i.serial || i.sku)} className="text-red-400/60 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>

          <div className="bg-[#111638] rounded-xl border border-purple-500/20 p-3 flex-shrink-0 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-blue-300/50 text-[10px] uppercase tracking-wider">Refund Method</span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-full px-2 py-0.5">Gift Card (new)</span>
            </div>
            <div className="flex justify-between text-blue-300/50 text-xs"><span>Subtotal</span><span>−${subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between text-blue-300/50 text-xs"><span>Tax</span><span>−${tax.toFixed(2)}</span></div>
            <div className={`flex justify-between ${THEME.totalText} text-lg font-bold pt-1.5 border-t border-purple-500/10`}><span>REFUND</span><span>${total.toFixed(2)}</span></div>
            <Button onClick={processRefund} disabled={returnItems.length === 0 || processing} className={`w-full ${THEME.btn} font-bold disabled:opacity-40`}>
              {processing ? "Processing..." : `Process ${cfg.title} — $${total.toFixed(2)}`}
            </Button>
          </div>
        </>
      )}

      <POSSerialVerifyDialog
        open={!!serialVerify}
        item={serialVerify?.product}
        mode="inventory"
        verify={verifyInventorySerial}
        onVerified={onSerialVerified}
        onClose={() => setSerialVerify(null)}
      />
    </div>
  );
}