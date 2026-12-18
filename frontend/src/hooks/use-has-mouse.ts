import * as React from "react";

const MOUSE_QUERY = "(hover: hover) and (pointer: fine)";

function subscribe(callback: () => void) {
  const mediaQueryList = window.matchMedia(MOUSE_QUERY);
  mediaQueryList.addEventListener("change", callback);
  return () => mediaQueryList.removeEventListener("change", callback);
}

/** True where the device reports a mouse. Called once per page, not per row. */
export function useHasMouse() {
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(MOUSE_QUERY).matches,
    () => false,
  );
}
