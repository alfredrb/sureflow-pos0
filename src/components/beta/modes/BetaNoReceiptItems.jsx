import React from "react";
import { Search, PackageSearch } from "lucide-react";
import { Input } from "@/components/ui/input";
import BetaQtyLine from "@/components/beta/modes/BetaQtyLine";
import BetaTotalRow from "@/components/beta/modes/BetaTotalRow";
import BetaNotice from "@/components/beta/modes/BetaNotice";
import BetaEmpty from "@/components/beta/modes/BetaEmpty";
import BetaModeFooter from "@/components/beta/modes/BetaModeFooter";

// Picking the items and issuing the refund on a beta no-receipt return.
export default function BetaNoReceiptItems({ nr, onBack, backLabel }) {
  const { returnItems, managerAuth } = nr;
  return (
    <>
      <div className="grid flex-1 grid-cols-1 gap-8 overflow-hidden p-6 md:grid-cols-[1fr_18rem]">
        <div className="flex min-h-0 flex-col gap-3">
          <div className="relative flex-shrink-0">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={nr.itemSearch}
              onChange={e => nr.setItemSearch(e.target.value)}
              placeholder="Search for the item coming back"
              data-softkeyboard=""
              className="h-14 rounded-full border-2 border-brand pl-12 text-lg md:text-lg"
            />
          </div>
          {nr.posWarn && <BetaNotice>{nr.posWarn}</BetaNotice>}
          {nr.matchedProducts.length > 0 && (
            <div className="max-h-48 flex-shrink-0 overflow-y-auto rounded-lg border border-border">
              {nr.matchedProducts.map(p => (
                <button
                  key={p.sku}
                  type="button"
                  onClick={() => nr.addItem(p)}
                  className="flex h-12 w-full items-center justify-between gap-3 border-b border-border px-4 text-left text-base text-foreground last:border-b-0 hover:bg-muted"
                >
                  <span className="truncate">{p.name}</span>
                  <span className="flex-shrink-0 tabular-nums text-muted-foreground">${p.price.toFixed(2)}</span>
                </button>
              ))}
            </div>
          )}
          {returnItems.length === 0 ? (
            <BetaEmpty icon={PackageSearch} title="Add the items coming back" hint="Search by item name or number, then tap the item." />
          ) : (
            <div className="flex-1 overflow-y-auto pr-2">
              {returnItems.map(i => (
                <BetaQtyLine
                  key={i.serial || i.sku}
                  name={i.name}
                  serialized={i.serialized}
                  detail={`$${i.price.toFixed(2)} each${i.serial ? ` · SN ${i.serial}` : ""}`}
                  qty={i.qty}
                  onMinus={i.serialized ? undefined : () => nr.setQty(i.sku, i.qty - 1)}
                  onPlus={() => nr.setQty(i.sku, i.qty + 1)}
                  total={i.total.toFixed(2)}
                  onRemove={() => nr.removeItem(i.serial || i.sku)}
                />
              ))}
            </div>
          )}
        </div>
        <div>
          <BetaTotalRow label="Customer ID" value={nr.needsCustomerId ? nr.customerId : "Not captured"} />
          {nr.needsCustomerId && (
            <button type="button" onClick={nr.changeCustomer} className="py-2 text-sm font-medium text-brand">Change customer</button>
          )}
          {managerAuth && <BetaTotalRow label="Approved by" value={managerAuth.full_name} />}
          <BetaTotalRow label="Refund to" value="New gift card" />
          <BetaTotalRow label="Subtotal" value={`-$${nr.subtotal.toFixed(2)}`} />
          <BetaTotalRow label="Tax" value={`-$${nr.tax.toFixed(2)}`} />
          <BetaTotalRow label="Refund" value={`$${nr.total.toFixed(2)}`} strong />
        </div>
      </div>
      <BetaModeFooter
        cancelLabel={backLabel}
        onCancel={onBack}
        cancelDisabled={nr.processing}
        actionLabel={nr.processing ? "Processing..." : `Refund $${nr.total.toFixed(2)} to gift card`}
        onAction={nr.processRefund}
        actionDisabled={returnItems.length === 0 || nr.processing}
      />
    </>
  );
}