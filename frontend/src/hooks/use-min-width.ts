import * as React from "react";

/** Whether the window is at least `px` wide. `false` on the server. */
export function useMinWidth(px: number) {
  const query = `(min-width: ${px}px)`;
  return React.useSyncExternalStore(
    (callback) => {
      const mediaQueryList = window.matchMedia(query);
      mediaQueryList.addEventListener("change", callback);
      return () => mediaQueryList.removeEventListener("change", callback);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
