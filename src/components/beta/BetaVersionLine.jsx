import React, { useEffect, useRef, useState } from "react";
import { GitBranch } from "lucide-react";
import { getLatestVersionString, VERSION_FALLBACK } from "@/lib/appVersion";

const HOLD_MS = 450;

// Version line at the foot of the beta menu. A tap opens the release notes; holding it
// asks for diagnostics, the same gesture the standard register uses.
export default function BetaVersionLine({ diagnosticsMode, onTap, onHold }) {
  const [version, setVersion] = useState(VERSION_FALLBACK);
  const timer = useRef(null);
  const held = useRef(false);

  useEffect(() => { getLatestVersionString().then(setVersion).catch(() => {}); }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const start = () => {
    held.current = false;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { held.current = true; onHold(); }, HOLD_MS);
  };
  const cancel = () => clearTimeout(timer.current);
  const click = () => {
    cancel();
    if (held.current) { held.current = false; return; }
    onTap();
  };

  return (
    <button
      type="button"
      onMouseDown={start}
      onMouseUp={cancel}
      onMouseLeave={cancel}
      onTouchStart={start}
      onTouchEnd={cancel}
      onClick={click}
      className="flex w-full select-none items-center gap-2 px-3 py-2 text-left font-mono text-xs text-muted-foreground hover:text-foreground"
    >
      <GitBranch className="h-3.5 w-3.5" /> Version {version}{diagnosticsMode ? " · Diagnostics" : ""}
    </button>
  );
}