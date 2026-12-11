"use client";

import { useEffect, useState } from "react";

/**
 * Shared flash-deal countdown. Remaining time is computed client-side from
 * the `deadline` prop (ISO string) and ticks once a second.
 *
 * It renders a static placeholder on the server and during the first client
 * render, then starts ticking after mount — otherwise server HTML and client
 * HTML would disagree about "now" and React would report a hydration mismatch.
 */
export default function CountdownTimer({ deadline }: { deadline: string }) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const target = new Date(deadline).getTime();
    const tick = () => setRemaining(Math.max(0, target - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadline]);

  if (remaining === null) {
    return (
      <span className="countdown" aria-hidden="true">
        <span className="countdown__digits">--</span>
        <span className="countdown__sep">:</span>
        <span className="countdown__digits">--</span>
        <span className="countdown__sep">:</span>
        <span className="countdown__digits">--</span>
      </span>
    );
  }

  const totalSeconds = Math.floor(remaining / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <span className="countdown" role="timer" aria-live="off">
      <span className="sr-only">
        {remaining === 0 ? "Deal ended" : `Ends in ${hours} hours ${minutes} minutes`}
      </span>
      <span className="countdown__digits" aria-hidden="true">{pad(hours)}</span>
      <span className="countdown__sep" aria-hidden="true">:</span>
      <span className="countdown__digits" aria-hidden="true">{pad(minutes)}</span>
      <span className="countdown__sep" aria-hidden="true">:</span>
      <span className="countdown__digits" aria-hidden="true">{pad(seconds)}</span>
    </span>
  );
}
