import type { ReactNode } from "react";

/**
 * The head of every Modernist page: a heavy bar, then the wordmark on the
 * grid's first column line and the page's facts on its second.
 */
export function ModernistMasthead({ children }: { children: ReactNode }) {
  return (
    <header className="mo-masthead mo-grid">
      <h1 className="mo-wordmark">The Daily Reader</h1>
      <p className="mo-facts">{children}</p>
    </header>
  );
}
