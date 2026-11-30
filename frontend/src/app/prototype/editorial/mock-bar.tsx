"use client";

import { useSyncExternalStore } from "react";

import { PAIRINGS, VIEWS } from "./registry";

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
 * The control strip of the mock route. It switches the type pairing and the
 * view, and reports the live window size, which is what the layouts respond
 * to (#152 D6), so a width can be read off the device in hand.
 */
export function MockBar({
  directionName,
  pairingId,
  onPairingChange,
  view,
  onViewChange,
}: {
  directionName: string;
  pairingId: string;
  onPairingChange: (id: string) => void;
  view: string;
  onViewChange: (id: string) => void;
}) {
  const windowSize = useSyncExternalStore(
    subscribeToResize,
    readWindowSize,
    readServerWindowSize,
  );
  return (
    <aside className="mock-bar" aria-label="Mock controls">
      <span>{directionName}</span>
      <select
        className="mock-bar-select"
        aria-label="Type pairing"
        value={pairingId}
        onChange={(event) => onPairingChange(event.target.value)}
      >
        {PAIRINGS.map((pairing) => (
          <option key={pairing.id} value={pairing.id}>
            {pairing.name}
          </option>
        ))}
      </select>
      <select
        className="mock-bar-select"
        aria-label="View"
        value={view}
        onChange={(event) => onViewChange(event.target.value)}
      >
        {VIEWS.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      <output className="mock-bar-size" aria-label="Window size">
        {windowSize}
      </output>
    </aside>
  );
}
