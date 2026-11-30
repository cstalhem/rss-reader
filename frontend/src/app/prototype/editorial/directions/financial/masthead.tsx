import type { ReactNode } from "react";

/**
 * The head of every Financial daily page: the nameplate set to the left, the
 * edition line to the right, and under them the band that indexes the page's
 * sections.
 */
export function FinancialMasthead({
  edition,
  children,
}: {
  /** The line beside the nameplate: the date, or a count. */
  edition: ReactNode;
  /** The section index, set in the band under the nameplate. */
  children?: ReactNode;
}) {
  return (
    <header className="fd-masthead">
      <div className="fd-nameplate-row">
        <h1 className="fd-nameplate">The Daily Reader</h1>
        <p className="fd-edition">{edition}</p>
      </div>
      {children && <div className="fd-band">{children}</div>}
    </header>
  );
}
