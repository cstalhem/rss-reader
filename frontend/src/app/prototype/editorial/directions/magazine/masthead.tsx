import type { ReactNode } from "react";

/**
 * The running head of every Magazine page. Magazine has no nameplate: the
 * wordmark is a quiet line of small caps, and the page's own title is the
 * largest thing on it.
 */
export function MagazineMasthead({ children }: { children: ReactNode }) {
  return (
    <header className="mg-masthead">
      <h1 className="mg-wordmark">The Daily Reader</h1>
      <p className="mg-issue">{children}</p>
    </header>
  );
}
