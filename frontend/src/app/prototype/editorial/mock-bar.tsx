"use client";

import { useSyncExternalStore } from "react";

import { DIRECTIONS, PAIRINGS, VIEWS } from "./registry";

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
 * The control strip of the mock route. It switches the direction, the type
 * pairing and the view, and reports the live window size, which is what the layouts respond
 * to (#152 D6), so a width can be read off the device in hand.
 */
export function MockBar({
  directionId,
  onDirectionChange,
  pairingId,
  onPairingChange,
  view,
  onViewChange,
}: {
  directionId: string;
  onDirectionChange: (id: string) => void;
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
      <select
        className="mock-bar-select"
        aria-label="Direction"
        value={directionId}
        onChange={(event) => onDirectionChange(event.target.value)}
      >
        {DIRECTIONS.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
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
