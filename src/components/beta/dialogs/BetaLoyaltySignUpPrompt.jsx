import React from "react";
import { Check } from "lucide-react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaDialogMark from "@/components/beta/dialogs/BetaDialogMark";
import BetaDetailRows from "@/components/beta/dialogs/BetaDetailRows";
import BetaEntryField from "@/components/beta/dialogs/BetaEntryField";
import BetaPadButton from "@/components/beta/dialogs/BetaPadButton";
import { formatPhone } from "@/lib/loyaltyPinpad";

// Loyalty sign-up in the beta look: who the customer is on the left, their address on
// the right, then the new member's ID. Enrolling, the pinpad steps and the member
// record are the standard register's own.
export default function BetaLoyaltySignUpPrompt({
  open, onClose, form, setField, saving, created, padBusy, padAvailable, phoneFromPad, onAskPhone, onSubmit,
}) {
  const field = (key, label, autoFocus = false) => (
    <BetaEntryField plain letters autoFocus={autoFocus} label={label} value={form[key]} setValue={v => setField(key, v)} />
  );

  if (created) return (
    <BetaDialog
      open={open}
      onClose={onClose}
      mark={<BetaDialogMark icon={Check} tone="success" />}
      title="Member enrolled"
      description="The customer gives this Loyalty ID at checkout to earn and redeem rewards."
      footer={<BetaDialogButton tone="primary" onClick={onClose}>Done</BetaDialogButton>}
    >
      <BetaDetailRows
        rows={[
          { label: "Name", value: created.name },
          { label: "Loyalty ID", value: created.loyalty_id },
          { label: "Consent", value: created.consent_on_pinpad ? "Agreed on the pinpad" : "" },
        ]}
      />
    </BetaDialog>
  );

  return (
    <BetaDialog
      open={open}
      onClose={onClose}
      title="Loyalty sign-up"
      description={`Enter the customer's details. Only the name is needed.${padAvailable ? " The customer confirms on the pinpad." : ""}`}
      keypad={
        <div className="space-y-4">
          <p className="text-base font-semibold text-foreground">Address</p>
          {field("address_street", "Street")}
          {field("address_city", "City")}
          <div className="grid grid-cols-2 gap-4">
            {field("address_state", "State")}
            {field("address_zip", "ZIP")}
          </div>
        </div>
      }
      footer={
        <>
          <BetaDialogButton onClick={onClose}>Cancel</BetaDialogButton>
          <BetaDialogButton tone="primary" busy={saving} disabled={padBusy || !form.name.trim()} onClick={onSubmit}>Enroll member</BetaDialogButton>
        </>
      }
    >
      <div className="mt-6 space-y-4">
        {field("name", "Name", true)}
        {field("phone", "Phone")}
        {field("email", "Email")}
      </div>
      {padAvailable && (
        <BetaPadButton waiting={padBusy} disabled={saving} onClick={onAskPhone}>Have the customer key their phone on the pinpad</BetaPadButton>
      )}
      {phoneFromPad && (
        <p className="mt-3 flex items-center gap-1 text-sm text-success">
          <Check className="h-4 w-4 flex-shrink-0" /> {formatPhone(form.phone)} confirmed by the customer
        </p>
      )}
    </BetaDialog>
  );
}