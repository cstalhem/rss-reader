import type { ReactNode } from "react";

/**
 * The running head of every Review page: the wordmark and the page's folio on
 * one line over a single rule, set on the text column and its margin.
 */
export function ReviewRunningHead({ children }: { children: ReactNode }) {
  return (
    <header className="rv-head">
      <h1 className="rv-wordmark">The Daily Reader</h1>
      <p className="rv-folio">{children}</p>
    </header>
  );
}
