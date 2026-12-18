import React, { useState } from "react";
import { PauseCircle, PlayCircle, Lock, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";

const pill = "h-11 flex-1 rounded-full text-sm";

// Pause, close and reopen one overseen self-checkout lane, run by the operator signed
// on to this register.
export default function BetaScoLaneControls({ lane, onPause, onResume, onCloseLane, onOpenLane }) {
  const [confirmClose, setConfirmClose] = useState(false);

  if (confirmClose) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-foreground">Take {lane.register_id} out of service?</p>
        <div className="flex gap-3">
          <Button className={`${pill} bg-critical text-critical-foreground hover:bg-critical/90`} onClick={() => { setConfirmClose(false); onCloseLane("Closed by attendant"); }}>
            Close lane
          </Button>
          <Button variant="outline" className={pill} onClick={() => setConfirmClose(false)}>Keep open</Button>
        </div>
      </div>
    );
  }

  if (lane.sco_closed) {
    return (
      <Button className="h-11 w-full rounded-full bg-brand text-sm text-brand-foreground hover:bg-brand/90" onClick={onOpenLane}>
        <Unlock /> Open lane
      </Button>
    );
  }

  return (
    <div className="flex gap-3">
      <Button variant="outline" className={pill} onClick={lane.paused ? onResume : onPause}>
        {lane.paused ? <PlayCircle /> : <PauseCircle />} {lane.paused ? "Resume" : "Pause"}
      </Button>
      <Button variant="outline" className={`${pill} border-critical text-critical hover:bg-critical/10 hover:text-critical`} onClick={() => setConfirmClose(true)}>
        <Lock /> Close
      </Button>
    </div>
  );
}