"use client";

import { useSearchParams } from "next/navigation";

const ARTICLE_PARAM = "article";

/**
 * The open article of the mock, which the URL holds (`?article=<id>`) so that
 * a reload, a shared link and the back button all keep it.
 */
export function useOpenArticle() {
  const searchParams = useSearchParams();
  const raw = searchParams.get(ARTICLE_PARAM);
  const openArticleId = raw !== null && /^\d+$/.test(raw) ? Number(raw) : null;

  /** The URL that opens an article, or closes the reader for `null`. Every other choice in the URL is kept. */
  function articleHref(articleId: number | null) {
    const params = new URLSearchParams(searchParams);
    if (articleId === null) params.delete(ARTICLE_PARAM);
    else params.set(ARTICLE_PARAM, String(articleId));
    return `?${params}`;
  }

  return { openArticleId, articleHref };
}
