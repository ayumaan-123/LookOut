import { useCallback, useEffect, useMemo, useState } from "react";
import { runEvents } from "@/data/mockRun";

export const useRunController = () => {
  const [eventCount, setEventCount] = useState(2);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    if (paused || eventCount >= runEvents.length) return undefined;
    const timer = window.setTimeout(
      () => setEventCount((count) => Math.min(count + 1, runEvents.length)),
      1400 / speed,
    );
    return () => window.clearTimeout(timer);
  }, [eventCount, paused, speed]);

  const restart = useCallback(() => {
    setEventCount(1);
    setPaused(false);
    setRunId((id) => id + 1);
  }, []);

  return useMemo(
    () => ({
      events: runEvents.slice(0, eventCount),
      complete: eventCount === runEvents.length,
      progress: eventCount / runEvents.length,
      paused,
      setPaused,
      speed,
      setSpeed,
      runId,
      restart,
    }),
    [eventCount, paused, restart, runId, speed],
  );
};