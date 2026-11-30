"use client";

import DOMPurify from "dompurify";
import { useMemo } from "react";

import type { Article } from "@/lib/types";

/**
 * An article's text as sanitized HTML, ready for `dangerouslySetInnerHTML`:
 * its content, or its summary when the feed sent no content. Null while the
 * article loads and when it came without any text.
 */
export function useArticleBody(
  article: Pick<Article, "content" | "summary"> | undefined,
): string | null {
  const raw = article ? (article.content ?? article.summary) : null;
  return useMemo(() => (raw !== null ? DOMPurify.sanitize(raw) : null), [raw]);
}
