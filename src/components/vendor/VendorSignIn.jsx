import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2, Truck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { vendorSignIn } from "@/lib/vendorPortal";

// Sign-in for the Vendor Portal: the vendor's own Operator ID and PIN, checked on the
// server with the same lockout as every other sign-in.
export default function VendorSignIn({ onSignedIn }) {
  const [vendorId, setVendorId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!vendorId.trim() || !pin.trim()) { setError("Enter your Vendor ID and PIN."); return; }
    setError(""); setLoading(true);
    try {
      const data = await vendorSignIn(vendorId, pin);
      if (data.ok) { onSignedIn(data); return; }
      setError(data.error || "Invalid Vendor ID or PIN.");
      setPin("");
    } catch {
      setError("Could not reach the server. Try again.");
    }
    setLoading(false);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted p-4 font-body text-foreground">
      <Link to="/" className="absolute left-4 top-4 flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
      </Link>
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-brand-foreground">
        <Truck className="h-6 w-6" />
      </div>
      <h1 className="font-heading text-2xl font-bold">Vendor Portal</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">Sign in with your Vendor ID and PIN</p>

      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="space-y-1.5">
          <Label htmlFor="vendor-id">Vendor ID</Label>
          <Input id="vendor-id" value={vendorId} onChange={(e) => setVendorId(e.target.value)}
            autoComplete="off" autoFocus className="h-11 font-mono" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="vendor-pin">PIN</Label>
          <Input id="vendor-pin" type="password" value={pin} onChange={(e) => setPin(e.target.value)}
            autoComplete="off" className="h-11 font-mono" />
        </div>
        {error && <p className="text-center text-sm font-medium text-critical">{error}</p>}
        <Button type="submit" disabled={loading} className="h-11 w-full bg-brand text-brand-foreground hover:bg-brand/90">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Signing in..." : "Sign In"}
        </Button>
      </form>
    </div>
  );
}