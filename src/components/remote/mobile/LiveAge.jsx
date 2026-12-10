import React, { useState, useEffect } from "react";

// How long an alert has been waiting, counting up on screen. Reads no data.
export default function LiveAge({ since }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const secs = Math.max(0, Math.floor((now - new Date(since).getTime()) / 1000));
  const mins = Math.floor(secs / 60);
  const text = mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}:${String(secs % 60).padStart(2, "0")}`;
  return <span className="tabular-nums">{text}</span>;
}