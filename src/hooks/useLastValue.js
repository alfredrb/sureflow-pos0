import { useRef } from "react";

// The last value that was set. A pop-up keeps showing what it was about while it
// closes, instead of going blank on the way out.
export default function useLastValue(value) {
  const ref = useRef(value);
  if (value) ref.current = value;
  return ref.current;
}