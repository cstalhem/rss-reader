import type { ReactNode } from "react";

/**
 * The head of every Modern editorial page: a slab of ink across the page, and
 * under it a small heavy wordmark at the left edge. The wordmark stays small
 * so that the page's own headline carries the scale.
 */
export function ModernMasthead({ children }: { children: ReactNode }) {
  return (
    <header className="me-masthead">
      <h1 className="me-wordmark">The Daily Reader</h1>
      <p className="me-folio">{children}</p>
    </header>
  );
}
