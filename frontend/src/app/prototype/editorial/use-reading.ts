"use client";

import { useOpenArticle } from "./open-article";
import { useIsSpread } from "./use-spread";

/**
 * What a direction's list page needs to lay itself out: the open article, the
 * URL that opens or closes one, and whether the list and the reader show.
 *
 * One column in a narrow window: the reader takes the place of the list. A
 * window wide enough for a spread sets the list beside the reader (#152 D6).
 */
export function useReading() {
  const { openArticleId, articleHref } = useOpenArticle();
  const isWide = useIsSpread();
  const isReading = openArticleId !== null;

  return {
    /** The article the reader shows, or null when none is open. */
    openArticleId,
    articleHref,
    isReading,
    /** The list sits beside the open article. */
    isSpread: isReading && isWide,
    showList: !isReading || isWide,
  };
}
