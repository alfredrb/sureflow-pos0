import { useEffect, useRef } from "react";
import { saleTiming } from "@/lib/saleTiming";

// Clocks the sale on screen for a cashiered lane: when its first item went on, when
// payment was opened, and how long the lane stood free before it. Kept in memory only,
// so reopening the register screen starts the wait again from that moment.
export default function useSaleTiming({ cart, paymentOpen }) {
  const marks = useRef({ startedAt: null, tenderAt: null, freeSince: Date.now() });
  const completedAt = useRef(null);

  useEffect(() => {
    if (cart.length === 0) {
      marks.current.startedAt = null;
      marks.current.tenderAt = null;
      completedAt.current = null;
    } else if (!marks.current.startedAt) {
      marks.current.startedAt = Date.now();
    }
  }, [cart]);

  useEffect(() => {
    if (paymentOpen && cart.length > 0) marks.current.tenderAt = Date.now();
  }, [paymentOpen]);

  // The timing to save with the sale being completed right now.
  const read = () => {
    completedAt.current = Date.now();
    return saleTiming(marks.current, completedAt.current);
  };

  // The sale is off the screen: the lane is free from the moment it was completed.
  const release = () => {
    marks.current = { startedAt: null, tenderAt: null, freeSince: completedAt.current || Date.now() };
    completedAt.current = null;
  };

  return { read, release };
}