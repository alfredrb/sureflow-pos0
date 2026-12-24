import { useEffect, useRef, useState } from "react";
import { base44 } from "@/api/data";
import { storeToday } from "@/lib/storeDate";
import { associateSavings, clearAssociateDiscount, fitAssociateDiscount } from "@/lib/associateDiscount";

const FAILED = "The associate could not be checked. Try again.";

// The associate discount on the sale in progress, shared by the standard and the beta
// register. The associate keys their own Operator ID and PIN, the server answers with
// the rate and what is left of the month's limit, and qualifying items are then marked
// down as they are rung. It ends with the sale.
export default function useAssociateDiscount({ cart, setCart, products, operator, isOffline, writeLog, toast }) {
  const [open, setOpen] = useState(false);
  const [associateId, setAssociateId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  // The server's answer while the discount is on: { associate, rate, remaining, month }.
  const [applied, setApplied] = useState(null);
  const warned = useRef(false);

  // Keeps the sale in step: an item rung after the discount went on is marked down too,
  // and nothing goes past the month's limit. An emptied sale ends the discount.
  useEffect(() => {
    if (!applied) return;
    if (cart.length === 0) { setApplied(null); return; }
    const { cart: fitted, held } = fitAssociateDiscount(cart, products, applied);
    if (fitted !== cart) setCart((now) => fitAssociateDiscount(now, products, applied).cart);
    if (held > 0 && !warned.current) {
      warned.current = true;
      toast({
        title: "Monthly Limit Reached",
        description: `Not every item fits in what ${applied.associate.full_name} has left this month. Those items stay at full price.`,
        variant: "destructive",
      });
    }
  }, [cart, applied, products]);

  const openPrompt = () => {
    if (!applied && isOffline) {
      toast({ title: "Not Available Offline", description: "The associate discount needs a connection to check the associate.", variant: "destructive" });
      return;
    }
    if (!applied && cart.length === 0) {
      toast({ title: "Nothing To Discount", description: "Add items to the sale first.", variant: "destructive" });
      return;
    }
    setAssociateId(""); setPin(""); setError(""); setOpen(true);
  };

  const verify = async () => {
    setError("");
    if (!associateId.trim() || !pin.trim()) { setError("Enter the associate's Operator ID and PIN."); return; }
    let answer;
    try {
      const res = await base44.functions.invoke("associateDiscount", {
        action: "verify", operator_id: associateId.trim(), pin: pin.trim(),
        cashier_id: operator?.operator_id || "", month: storeToday().slice(0, 7),
      });
      answer = res.data;
    } catch (e) {
      answer = { ok: false, error: e?.response?.data?.error || FAILED };
    }
    if (!answer?.ok) { setPin(""); setError(answer?.error || FAILED); return; }

    const next = { associate: answer.associate, rate: answer.rate, remaining: answer.remaining, month: answer.month };
    const saved = associateSavings(fitAssociateDiscount(cart, products, next).cart);
    warned.current = false;
    setApplied(next); setOpen(false); setAssociateId(""); setPin("");
    writeLog("override", `Associate discount applied: ${next.associate.full_name} (${next.associate.operator_id}), ${next.rate}% off`);
    toast({
      title: "Associate Discount Applied",
      description: saved > 0
        ? `${next.associate.full_name}: ${next.rate}% off, $${saved.toFixed(2)} saved so far.`
        : `${next.associate.full_name}: nothing on this sale qualifies yet.`,
    });
  };

  const remove = () => {
    if (!applied) return;
    setCart((now) => clearAssociateDiscount(now));
    writeLog("override", `Associate discount removed: ${applied.associate.full_name} (${applied.associate.operator_id})`);
    toast({ title: "Associate Discount Removed", description: "Those items are back at full price." });
    setApplied(null); setOpen(false);
  };

  return {
    open, close: () => setOpen(false), openPrompt, applied, saved: associateSavings(cart),
    associateId, setAssociateId, pin, setPin, error, verify, remove,
  };
}