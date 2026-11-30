"use client";

import { useSyncExternalStore } from "react";

/**
 * The narrowest window, in CSS pixels, that gets a spread: the list beside the
 * reader. It sits under the roughly 669 an opened fold phone is assumed to
 * report (#152 D9); the mock bar's size readout is the check.
 */
const SPREAD_MIN_WIDTH = 640;

function subscribeToResize(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

/**
 * Whether the window is wide enough for a spread. The window's width decides,
 * never a device or a fold state (#152 D6). The server has no window and
 * renders one column.
 */
export function useIsSpread() {
  return useSyncExternalStore(
    subscribeToResize,
    () => window.innerWidth >= SPREAD_MIN_WIDTH,
    () => false,
  );
}
