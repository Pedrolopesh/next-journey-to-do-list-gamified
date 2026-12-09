import { useEffect, useState } from 'react';

const SHOWN_MS = 2500;

/** How much a value just went up, for a moment; 0 the rest of the time and when it goes down. */
export function useGain(value: number | undefined): number {
  const [last, setLast] = useState(value);
  const [gain, setGain] = useState(0);
  // compared during render (not in an effect), as React asks of state derived from a prop
  if (value !== last) {
    setLast(value);
    setGain(last !== undefined && value !== undefined && value > last ? value - last : 0);
  }
  useEffect(() => {
    if (!gain) return;
    const timer = setTimeout(() => {
      setGain(0);
    }, SHOWN_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [gain]);
  return gain;
}
