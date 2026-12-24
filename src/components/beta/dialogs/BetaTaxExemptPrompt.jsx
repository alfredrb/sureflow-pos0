import React from "react";
import BetaDialog from "@/components/beta/dialogs/BetaDialog";
import BetaDialogButton from "@/components/beta/dialogs/BetaDialogButton";
import BetaDetailRows from "@/components/beta/dialogs/BetaDetailRows";
import BetaEntryField from "@/components/beta/dialogs/BetaEntryField";

// Tax exempt check in the beta look. Looking the ID up and removing the tax are the
// standard register's own. Confirm is offered only while the ID in the field is the
// one that was looked up.
export default function BetaTaxExemptPrompt({ open, onClose, idInput, setIdInput, lookup, onLookup, onConfirm }) {
  const profile = lookup?.error ? null : lookup?.profile;
  const current = !!profile && profile.tax_exempt_id === idInput.trim();
  const run = () => idInput.trim() && onLookup();
  const town = profile ? [profile.address_city, profile.address_state].filter(Boolean).join(", ") : "";

  return (
    <BetaDialog
      open={open}
      onClose={onClose}
      title="Tax exempt"
      description="Enter the Tax Exempt ID issued to the customer. The register checks it before removing tax."
      footer={
        <>
          <BetaDialogButton onClick={onClose}>Cancel</BetaDialogButton>
          {current ? (
            <BetaDialogButton tone="primary" onClick={() => onConfirm(profile)}>Confirm and remove tax</BetaDialogButton>
          ) : (
            <BetaDialogButton tone="primary" busy={!!lookup?.loading} disabled={!idInput.trim()} onClick={run}>Look up</BetaDialogButton>
          )}
        </>
      }
    >
      <BetaEntryField autoFocus letters className="mt-6" label="Tax Exempt ID" value={idInput} setValue={setIdInput} onEnter={run} />
      {lookup?.error && <p className="mt-3 text-sm text-destructive">Not verified. {lookup.error}.</p>}
      {profile && (
        <>
          <p className="mt-5 text-sm font-semibold text-success">Profile found. Check that it matches the customer.</p>
          <BetaDetailRows
            rows={[
              { label: "Name", value: profile.name },
              { label: "Type", value: [profile.entity_type, profile.exemption_type].filter(Boolean).join(", ") },
              { label: "Location", value: [town, profile.address_zip].filter(Boolean).join(" ") },
              { label: "Tax Exempt ID", value: profile.tax_exempt_id },
            ]}
          />
        </>
      )}
    </BetaDialog>
  );
}