import React, { useEffect, useState } from "react";
import { Search, Hash, Tag, Award, PauseCircle, PlayCircle, Star, Megaphone, Utensils, MessageSquare, Users } from "lucide-react";
import useBetaRegister from "@/hooks/useBetaRegister";
import POSPausedScreen from "@/components/pos/POSPausedScreen";
import POSSoftKeyboard from "@/components/pos/POSSoftKeyboard";
import BetaTopBar from "@/components/beta/BetaTopBar";
import BetaIconButton from "@/components/beta/BetaIconButton";
import BetaBanners from "@/components/beta/BetaBanners";
import BetaActionBar from "@/components/beta/BetaActionBar";
import BetaCheckout from "@/components/beta/BetaCheckout";
import BetaItemLookup from "@/components/beta/BetaItemLookup";
import BetaActionCodes from "@/components/beta/BetaActionCodes";
import BetaModeView from "@/components/beta/BetaModeView";
import BetaStatusLine from "@/components/beta/BetaStatusLine";
import BetaKeyInDialog from "@/components/beta/BetaKeyInDialog";
import BetaMoreOptions from "@/components/beta/BetaMoreOptions";
import BetaMenu from "@/components/beta/BetaMenu";
import BetaMenuPanels from "@/components/beta/BetaMenuPanels";
import BetaSaleDialogs from "@/components/beta/BetaSaleDialogs";
import BetaLaneDialogs from "@/components/beta/BetaLaneDialogs";

const MODE_TITLES = { returns: "Returns", exchange: "Exchange", cs: "Customer service", sco: "Self-checkout lanes", diagnostics: "Diagnostics" };

// Beta register: a streamlined touch screen over the same lane rules, tenders, logging
// and safeguards as the standard register.
export default function BetaRegister() {
  const lane = useBetaRegister();
  const [codesOpen, setCodesOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [panel, setPanel] = useState(null);
  const sale = lane.posMode === "sale";

  // Leaving the sale for another mode puts the lookup and action code screens away.
  useEffect(() => {
    if (!sale) { setCodesOpen(false); lane.setLookupOpen(false); }
  }, [sale]);

  if (lane.loading) return (
    <div className="flex h-screen w-screen items-center justify-center bg-background">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand/30 border-t-brand" />
    </div>
  );

  if (lane.registerPaused) return (
    <POSPausedScreen
      operatorId={lane.pauseUnlockId}
      setOperatorId={lane.setPauseUnlockId}
      pin={lane.pauseUnlockPin}
      setPin={lane.setPauseUnlockPin}
      error={lane.pauseUnlockError}
      onUnlock={lane.handlePauseUnlock}
    />
  );

  const view = !sale ? "mode" : lane.lookupOpen ? "lookup" : codesOpen ? "codes" : "checkout";
  const toCheckout = () => { lane.setLookupOpen(false); setCodesOpen(false); };
  const openCodes = () => {
    if (!sale) { lane.setActionCodeOpen(true); return; }
    lane.setLookupOpen(false);
    setCodesOpen(true);
  };
  const actions = [
    { label: "Look up items", icon: Search, onClick: () => lane.setLookupOpen(true) },
    { label: "Key in item", icon: Hash, onClick: () => lane.setKeyInOpen(true) },
    { label: "Price check", icon: Tag, onClick: () => lane.runAction("price_check", "Price check") },
    { label: "Loyalty", icon: Award, onClick: () => lane.setLoyaltyLookupOpen(true) },
    { label: "Suspend", icon: PauseCircle, onClick: () => lane.runAction("suspend", "Suspend"), disabled: lane.cart.length === 0 },
    { label: "Resume", icon: PlayCircle, onClick: () => lane.runAction("resume", "Resume") },
  ];

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background font-body text-foreground">
      <BetaTopBar
        title={view === "mode" ? MODE_TITLES[lane.posMode] : "Checkout"}
        onMenu={view === "checkout" || view === "mode" ? () => lane.setMenuOpen(true) : undefined}
        onExit={view === "checkout" ? undefined : view === "mode" ? () => lane.selectMode("sale") : toCheckout}
        exitLabel={view === "mode" ? "Checkout" : "Exit"}
        currentTime={lane.currentTime}
        registerId={lane.registerId}
        operator={lane.operator}
      >
        {lane.lunchState?.upcoming && (
          <BetaIconButton icon={Utensils} label="Scheduled lunch coming up" alert onClick={() => lane.setLunchDialogOpen(true)} />
        )}
        {lane.registerFeatures.feature_attendant && (
          <BetaIconButton icon={Users} label="Self-checkout lanes" badge={lane.scoPending} onClick={() => lane.selectMode("sco")} />
        )}
        <BetaIconButton icon={Star} label="Action codes" onClick={openCodes} />
        <BetaIconButton icon={Megaphone} label="Store news" badge={lane.newsAnnouncements.length} onClick={() => lane.setNewsOpen(true)} />
        <BetaIconButton icon={MessageSquare} label="Give feedback" onClick={() => setPanel("feedback")} />
      </BetaTopBar>

      <BetaBanners lane={lane} />

      {view === "checkout" && <BetaActionBar actions={actions} onMore={() => setMoreOpen(true)} />}
      {view === "checkout" && <BetaCheckout lane={lane} />}
      {view === "lookup" && (
        <BetaItemLookup
          products={lane.products}
          categoryLabels={lane.categoryLabels}
          cart={lane.cart}
          amountDue={lane.amountDue}
          onAdd={lane.addItem}
          onKeyIn={() => lane.setKeyInOpen(true)}
          onDone={toCheckout}
        />
      )}
      {view === "codes" && (
        <BetaActionCodes
          codes={lane.actionCodes}
          storeId={lane.storeId}
          registerId={lane.registerId}
          onRun={lane.handleActionCode}
          onKeyIn={() => lane.setActionCodeOpen(true)}
        />
      )}
      {view === "mode" && <BetaModeView lane={lane} />}

      {/* Lane messages show on this line in every mode but diagnostics, which shows them as pop-up notices. */}
      {lane.posMode !== "diagnostics" && (
        <BetaStatusLine
          drawerOpen={lane.drawerOpen}
          remotePending={lane.remoteRequestSent}
          onCancelRemotePending={lane.cancelRemoteOverride}
          buffer={lane.actionCodeBuffer}
          entryHint={sale ? "Enter rings up the item. The Action Code key runs it as a code." : "Enter looks up the transaction. The Action Code key runs it as a code."}
          message={lane.latestMessage}
          printerAlert={lane.printerAlert}
        />
      )}

      <BetaKeyInDialog open={lane.keyInOpen} onClose={() => lane.setKeyInOpen(false)} onSubmit={lane.keyInItem} />
      <BetaMoreOptions open={moreOpen} onClose={() => setMoreOpen(false)} lane={lane} />
      <BetaMenu lane={lane} onOpenPanel={setPanel} />
      <BetaMenuPanels panel={panel} onClose={() => setPanel(null)} lane={lane} />
      <BetaSaleDialogs lane={lane} />
      <BetaLaneDialogs lane={lane} />

      {!lane.softKeyboardDisabled && <POSSoftKeyboard />}
    </div>
  );
}