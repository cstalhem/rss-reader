import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The head of every Blend page: Broadsheet's nameplate over a ruled folio
 * line. While an article is open it is a single line instead, the name and
 * the way back, so the short screen goes to the article (#173).
 */
export function BlendMasthead({
  children,
  closeHref,
}: {
  /** The folio line under the nameplate. Left out while an article is open. */
  children?: ReactNode;
  /** The URL that closes the open article. Giving it sets the single line. */
  closeHref?: string;
}) {
  if (closeHref !== undefined) {
    return (
      <header className="bl-masthead bl-masthead-line">
        <h1 className="bl-nameplate">The Daily Reader</h1>
        <p className="bl-back">
          <Link href={closeHref} prefetch={false}>
            ← Contents
          </Link>
        </p>
      </header>
    );
  }
  return (
    <header className="bl-masthead">
      <h1 className="bl-nameplate">The Daily Reader</h1>
      <p className="bl-folio">{children}</p>
    </header>
  );
}
