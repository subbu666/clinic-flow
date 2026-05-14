import { useEffect, useState } from "react";

export function useCountdown(initialSeconds: number, autoStart = true) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [running, setRunning] = useState(autoStart);

  useEffect(() => {
    if (!running) return;
    if (seconds <= 0) { setRunning(false); return; }
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds, running]);

  const restart = (s = initialSeconds) => { setSeconds(s); setRunning(true); };
  return { seconds, running, restart, finished: seconds <= 0 };
}
