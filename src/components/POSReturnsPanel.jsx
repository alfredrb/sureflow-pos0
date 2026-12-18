import React from "react";
import useReturnFlow from "@/hooks/useReturnFlow";
import { RotateCcw } from "lucide-react";
import POSNoReceiptReturn from "@/components/pos/POSNoReceiptReturn";
import ReturnModeButtons from "@/components/pos/ReturnModeButtons";
import ReturnReasonDialog from "@/components/pos/ReturnReasonDialog";
import POSSerialVerifyDialog from "@/components/pos/POSSerialVerifyDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// Standard register Returns tab. The return rules live in useReturnFlow, which the
// beta register's Returns screen shares.
export default function ReturnsPanel(props) {
  const { operator, products, loadData, toast, onPreviewChange } = props;
  const {
    returnTxId, setReturnTxId, returnTransaction, setReturnTransaction, searching, selectedItems, setSelectedItems,
    overrideDialog, setOverrideDialog, overridePin, setOverridePin, overrideError, setOverrideError,
    overrideOperator, setOverrideOperator, expiredItems, setExpiredItems, returnMode, setReturnMode,
    reasonOpen, pendingItem, serialVerify, setSerialVerify, verifiedSerials,
    lookUp, refundedQty, remainingQty, isItemFullyRefunded, isItemExpired, isSerializedProduct,
    toggleItem, verifyReturnSerial, onSerialVerified, setReturnQty, handleOverrideSubmit,
    items, selectedCount, returnTotal, isPartial, confirmReturn, onItemReasonComplete, onItemReasonClose,
  } = useReturnFlow(props);

  return (
    <div className="flex-1 flex flex-col p-4 gap-3 overflow-hidden">
      <div className="flex items-center gap-2 flex-shrink-0">
        <RotateCcw className="w-4 h-4 text-purple-400" />
        <p className="text-purple-300 text-xs uppercase tracking-widest font-bold">Returns / Refunds</p>
      </div>

      {/* Return type buttons */}
      <ReturnModeButtons
        returnMode={returnMode}
        onSelect={(m) => { setReturnMode(m); setReturnTransaction(null); setSelectedItems({}); setOverrideOperator(null); setExpiredItems([]); onPreviewChange(null); }}
      />

      {returnMode === "receipt" && (
      <>
      {/* Search */}
      <div className="bg-[#111638] rounded-xl border border-purple-500/10 p-3 space-y-2 flex-shrink-0">
        <label className="text-blue-300/50 text-[10px] uppercase tracking-wider block">Look Up Transaction</label>
        <div className="flex gap-2">
          <Input
            value={returnTxId}
            onChange={e => setReturnTxId(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === "Enter" && lookUp(returnTxId)}
            placeholder="TX-XXXXXXXX"
            className="bg-[#0a0e27] border-purple-500/20 text-white font-mono placeholder:text-blue-300/20"
          />
          <Button disabled={searching || !returnTxId} onClick={() => lookUp(returnTxId)} className="bg-purple-600 hover:bg-purple-500 flex-shrink-0">
            {searching ? "..." : "Look Up"}
          </Button>
        </div>
      </div>

      {/* Result */}
      {returnTransaction ? (
        <div className="flex-1 flex flex-col gap-3 overflow-hidden">
          {/* TX summary */}
          <div className="bg-[#111638] rounded-xl border border-purple-500/20 p-3 flex-shrink-0 space-y-2">
            {Object.keys(refundedQty).length > 0 && (
              <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
                <span className="text-amber-400 text-[10px] font-bold uppercase tracking-wider">⚠ Partial Refund Already Issued</span>
                <span className="text-amber-300/70 text-[10px]">— remaining qty shown per item</span>
              </div>
            )}
            {overrideOperator && (
              <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/30 rounded-lg px-3 py-2">
                <span className="text-green-400 text-[10px] font-bold uppercase tracking-wider">✓ Override Approved</span>
                <span className="text-green-300/70 text-[10px]">by {overrideOperator.full_name}</span>
              </div>
            )}
            {expiredItems.length > 0 && !overrideOperator && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                <span className="text-red-400 text-[10px] font-bold uppercase tracking-wider">⚠ Return Period Expired</span>
                <span className="text-red-300/70 text-[10px]">— flagged items require CSM or Manager override to select</span>
              </div>
            )}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div><p className="text-blue-300/40 text-[10px]">TX ID</p><p className="text-white font-mono text-[10px]">{returnTransaction.transaction_id}</p></div>
              <div><p className="text-blue-300/40 text-[10px]">Payment</p><p className="text-white capitalize">{returnTransaction.payment_method}</p></div>
              <div><p className="text-blue-300/40 text-[10px]">Original Total</p><p className="text-purple-300 font-bold">${returnTransaction.total?.toFixed(2)}</p></div>
            </div>
          </div>

          {/* Item selection */}
          <div className="flex-1 overflow-y-auto bg-[#111638] rounded-xl border border-purple-500/20 p-3">
            <p className="text-blue-300/40 text-[10px] uppercase tracking-wider mb-2">Select Items to Return</p>
            <div className="space-y-2">
              {items.map((item, i) => {
                const fullyRefunded = isItemFullyRefunded(item);
                const isGiftCard = item.payment_method === "giftcard";
                const expired = isItemExpired(i);
                const needsOverride = expired && !overrideOperator;
                const checked = selectedItems[i] !== undefined;
                const alreadyReturnedQty = refundedQty[item.sku] || 0;
                const maxReturnable = remainingQty(item);
                return (
                  <div key={i}
                    className={`flex items-center gap-3 p-2 rounded-lg border transition-colors ${
                      fullyRefunded || isGiftCard
                        ? "border-gray-700/30 bg-gray-800/20 opacity-40 cursor-not-allowed"
                        : needsOverride
                        ? "border-red-500/30 bg-red-500/5 cursor-pointer hover:border-red-500/50"
                        : checked
                        ? "border-purple-500/40 bg-purple-500/10 cursor-pointer"
                        : "border-blue-500/10 bg-[#0a0e27] hover:border-blue-500/20 cursor-pointer"
                    }`}
                    onClick={() => !fullyRefunded && !isGiftCard && toggleItem(i, item)}>
                    {/* Checkbox / status icon */}
                    <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                      fullyRefunded || isGiftCard ? "border-gray-600 bg-gray-700" :
                      needsOverride ? "border-red-500/50" :
                      checked ? "bg-purple-600 border-purple-500" : "border-blue-500/30"
                    }`}>
                      {(fullyRefunded || isGiftCard) && <span className="text-gray-400 text-[10px]">✕</span>}
                      {!fullyRefunded && !isGiftCard && checked && <span className="text-white text-[10px] font-bold">✓</span>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-medium truncate ${fullyRefunded || isGiftCard ? "text-gray-500" : "text-white"}`}>{item.name}</p>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-blue-300/40 text-[10px]">${item.price?.toFixed(2)} ea</p>
                        {isGiftCard
                          ? <span className="text-[9px] text-red-400 font-bold uppercase">⚠ Refund Not Allowed</span>
                          : alreadyReturnedQty > 0 && !fullyRefunded
                          ? <span className="text-[9px] text-amber-400/80 font-bold uppercase">{alreadyReturnedQty} of {item.qty} returned · {maxReturnable} left</span>
                          : fullyRefunded
                          ? <span className="text-[9px] text-red-400/70 font-bold uppercase">All {item.qty} returned</span>
                          : <span className="text-blue-300/30 text-[10px]">qty: {item.qty}</span>
                        }
                        {needsOverride && <span className="text-[9px] text-red-400 font-bold uppercase">⚠ Past Return Period</span>}
                        {verifiedSerials[i] && <span className="text-[9px] text-indigo-400 font-bold font-mono">SN: {verifiedSerials[i]}</span>}
                      </div>
                    </div>
                    {checked && !fullyRefunded && (
                      <div className="flex items-center gap-1 flex-shrink-0" onClick={e => e.stopPropagation()}>
                        <button onClick={() => setReturnQty(i, (selectedItems[i] || 1) - 1, item)}
                          className="w-5 h-5 rounded bg-purple-600/30 text-purple-300 flex items-center justify-center hover:bg-purple-600/50 text-xs">−</button>
                        <span className="text-white text-xs w-5 text-center font-bold">{selectedItems[i]}</span>
                        <button onClick={() => setReturnQty(i, (selectedItems[i] || 1) + 1, item)}
                          className="w-5 h-5 rounded bg-purple-600/30 text-purple-300 flex items-center justify-center hover:bg-purple-600/50 text-xs">+</button>
                      </div>
                    )}
                    {!fullyRefunded && (
                      <p className="text-purple-300 text-xs font-semibold w-14 text-right flex-shrink-0">
                        {checked ? `$${(selectedItems[i] * item.price).toFixed(2)}` : `$${(maxReturnable * item.price).toFixed(2)}`}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer */}
          <div className="bg-[#111638] rounded-xl border border-purple-500/20 p-3 flex-shrink-0 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isPartial ? "bg-amber-500/20 text-amber-300" : "bg-purple-500/20 text-purple-300"}`}>
                  {selectedCount === 0 ? "NO ITEMS SELECTED" : isPartial ? "PARTIAL REFUND" : "TOTAL REFUND"}
                </span>
                <span className="text-blue-300/40 text-[10px]">{selectedCount} item{selectedCount !== 1 ? "s" : ""} selected</span>
              </div>
              <span className="text-white font-bold text-base">${returnTotal.toFixed(2)}</span>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => { setReturnTxId(""); setReturnTransaction(null); setSelectedItems({}); setOverrideOperator(null); setExpiredItems([]); onPreviewChange(null); }}
                variant="outline" className="flex-1 border-blue-500/20 text-blue-300 hover:bg-blue-500/10">Cancel</Button>
              <Button onClick={confirmReturn} disabled={selectedCount === 0}
                className="flex-1 bg-purple-600 hover:bg-purple-500 text-white font-bold disabled:opacity-40">
                Confirm Return — ${returnTotal.toFixed(2)}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-blue-300/20 gap-3">
          <RotateCcw className="w-12 h-12" />
          <p className="text-xs">Enter a Transaction ID above to begin a return</p>
        </div>
      )}
      </>
      )}

      {returnMode !== "receipt" && (
        <POSNoReceiptReturn
          mode={returnMode}
          operator={operator}
          products={products}
          loadData={loadData}
          toast={toast}
          onPreviewChange={onPreviewChange}
          onBack={() => { setReturnMode("receipt"); onPreviewChange(null); }}
        />
      )}

      {/* Override Dialog */}
      <Dialog open={overrideDialog} onOpenChange={v => { setOverrideDialog(v); if (!v) { setOverridePin(""); setOverrideError(""); } }}>
        <DialogContent className="bg-[#111638] border-red-500/20 text-white max-w-xs">
          <DialogHeader><DialogTitle className="text-red-400 text-sm">Return Period Override</DialogTitle></DialogHeader>
          <p className="text-blue-300/60 text-xs">This item is past its return period. A CSM or Manager PIN is required to proceed.</p>
          <Input
            type="password"
            placeholder="CSM / Manager PIN"
            value={overridePin}
            onChange={e => setOverridePin(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleOverrideSubmit()}
            className="bg-[#0a0e27] border-red-500/20 text-white text-center text-lg tracking-widest"
          />
          {overrideError && <p className="text-red-400 text-xs text-center">{overrideError}</p>}
          <Button onClick={handleOverrideSubmit} className="w-full bg-red-600 hover:bg-red-500 text-white">Authorize Override</Button>
        </DialogContent>
      </Dialog>

      <ReturnReasonDialog
        open={reasonOpen}
        items={pendingItem !== null ? [{ ...items[pendingItem], qty: isSerializedProduct(items[pendingItem]) ? 1 : remainingQty(items[pendingItem]) }] : []}
        onClose={onItemReasonClose}
        onComplete={onItemReasonComplete}
      />

      <POSSerialVerifyDialog
        open={!!serialVerify}
        item={serialVerify ? items[serialVerify.index] : null}
        mode={serialVerify?.mode || "inventory"}
        verify={verifyReturnSerial}
        onVerified={onSerialVerified}
        onClose={() => setSerialVerify(null)}
      />
    </div>
  );
}