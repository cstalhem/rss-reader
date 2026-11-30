"use client";

import { useSyncExternalStore } from "react";

function subscribeToResize(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

/** A string, so that two reads of an unchanged window compare equal. */
function readWindowSize() {
  return `${window.innerWidth} × ${window.innerHeight}`;
}

/** The server has no window; the size appears once the browser takes over. */
function readServerWindowSize() {
  return "– × –";
}

/**
 * The control strip of the mock route. It reports the live window size, which
 * is what the layouts respond to (#152 D6), so a width can be read off the
 * device in hand.
 */
export function MockBar({ directionName }: { directionName: string }) {
  const windowSize = useSyncExternalStore(
    subscribeToResize,
    readWindowSize,
    readServerWindowSize,
  );
  return (
    <aside className="mock-bar" aria-label="Mock controls">
      <span>{directionName}</span>
      <output className="mock-bar-size" aria-label="Window size">
        {windowSize}
      </output>
    </aside>
  );
}
