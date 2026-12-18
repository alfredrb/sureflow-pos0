import React from "react";
import POSTransactionSummary from "@/components/pos/POSTransactionSummary";
import POSStatusLine from "@/components/pos/POSStatusLine";
import POSReturnsPanel from "@/components/POSReturnsPanel";
import POSExchangePanel from "@/components/POSExchangePanel";
import CSServicePanel from "@/components/cs/CSServicePanel";
import SCOAttendantPanel from "@/components/pos/SCOAttendantPanel";
import POSTechnicianPanel from "@/components/POSTechnicianPanel";

// Returns, exchange, customer service, self-checkout oversight and diagnostics keep
// the standard register's own screens, shown inside the beta frame.
export default function BetaModeView({ lane }) {
  const { posMode, operator, products, loadData, toast } = lane;
  return (
    <div className="flex flex-1 overflow-hidden bg-[#0a0e27]">
      {!["diagnostics", "sco"].includes(posMode) && (
        <POSTransactionSummary
          posMode={posMode}
          cart={lane.cart}
          subtotal={lane.subtotal}
          tax={lane.tax}
          total={lane.total}
          sidePreview={lane.sidePreview}
          priceOverrideActive={lane.priceOverrideActive}
          onUpdateQty={lane.updateQty}
          onRemove={lane.removeFromCart}
          onEditPrice={lane.openPriceEdit}
          onOpenLoyalty={() => lane.setLoyaltyLookupOpen(true)}
          onPay={lane.pay}
          statusLine={
            <POSStatusLine
              entryHint="Enter = look up transaction  ·  Action Code key = code"
              actionCodeBuffer={lane.actionCodeBuffer}
              message={lane.latestMessage}
              drawerOpen={lane.drawerOpen}
              printerAlert={lane.printerAlert}
              remotePending={lane.remoteRequestSent}
              onCancelRemotePending={lane.cancelRemoteOverride}
            />
          }
        />
      )}
      <div className="flex flex-1 flex-col overflow-hidden">
        {posMode === "returns" && (
          <POSReturnsPanel operator={operator} products={products} loadData={loadData} toast={toast} onPreviewChange={lane.setSidePreview} onRegisterLookup={lane.registerPanelLookup} />
        )}
        {posMode === "exchange" && (
          <POSExchangePanel operator={operator} products={products} loadData={loadData} toast={toast} onPreviewChange={lane.setSidePreview} onRegisterLookup={lane.registerPanelLookup} />
        )}
        {posMode === "cs" && (
          <CSServicePanel
            operator={operator}
            products={products}
            cart={lane.cart}
            lastReceipt={lane.lastReceipt}
            toast={toast}
            loadData={loadData}
            onAddGiftCard={(giftCard) => lane.setCart(prev => [...prev, giftCard])}
            onPreviewChange={lane.setSidePreview}
            onApplyPriceMatch={lane.applyPriceMatch}
            pinpadContext={lane.pinpadContext}
            checkContext={lane.laneCheckContext}
          />
        )}
        {posMode === "sco" && <SCOAttendantPanel registerId={lane.registerId} operator={operator} />}
        {posMode === "diagnostics" && (
          <POSTechnicianPanel operator={operator} loadData={loadData} writeLog={lane.writeLog} toast={toast} registerFeatures={lane.registerFeatures} onUpdateFeatures={lane.handleUpdateFeatures} />
        )}
      </div>
    </div>
  );
}