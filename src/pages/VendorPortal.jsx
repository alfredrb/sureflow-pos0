import React, { useEffect, useState } from "react";
import { Loader2, LogOut, RefreshCw, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import VendorSignIn from "@/components/vendor/VendorSignIn";
import VendorReport from "@/components/vendor/VendorReport";
import { clearVendorSession, loadVendorSession, vendorApi } from "@/lib/vendorPortal";

// The Vendor Portal: the only place a vendor signs in. It shows their own company's
// products and sales and changes nothing.
export default function VendorPortal() {
  const [session, setSession] = useState(loadVendorSession);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(!!session);
  const [loadFailed, setLoadFailed] = useState(false);

  const endSession = () => { clearVendorSession(); setSession(null); setReport(null); };

  const load = async (token) => {
    setLoading(true); setLoadFailed(false);
    try {
      const data = await vendorApi("dashboard", { token });
      if (data.ok) setReport(data.report);
      else endSession();
    } catch {
      setLoadFailed(true);
    }
    setLoading(false);
  };

  // Picks up a session kept from earlier in this browser tab.
  useEffect(() => { if (session?.token) load(session.token); }, []);

  const signedIn = (data) => {
    setSession({ token: data.token, vendor: data.vendor });
    setReport(data.report);
  };

  const signOut = async () => {
    const token = session.token;
    endSession();
    await vendorApi("sign_out", { token });
  };

  if (!session) return <VendorSignIn onSignedIn={signedIn} />;

  return (
    <div className="min-h-screen bg-muted font-body text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-brand-foreground">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-heading font-bold leading-tight">Vendor Portal</p>
              <p className="text-xs text-muted-foreground">{session.vendor.company_name} · {session.vendor.company_id}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => load(session.token)} disabled={loading}><RefreshCw className={loading ? "animate-spin" : ""} /> Refresh</Button>
            <Button variant="outline" size="sm" onClick={signOut}><LogOut /> Sign out</Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-4 p-4">
        {loadFailed ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <p className="font-heading font-semibold">Your figures could not be loaded</p>
            <p className="mt-1 text-sm text-muted-foreground">Check the connection and try again.</p>
            <Button onClick={() => load(session.token)} className="mt-4 bg-brand text-brand-foreground hover:bg-brand/90">Try again</Button>
          </div>
        ) : report ? (
          <VendorReport report={report} />
        ) : (
          <div className="flex justify-center p-10"><Loader2 className="h-6 w-6 animate-spin text-brand" /></div>
        )}
      </main>
    </div>
  );
}