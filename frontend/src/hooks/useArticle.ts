"use client";

import { useQuery } from "@tanstack/react-query";
import { ApiError, fetchArticle } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";

export function useArticle(id: number | null) {
  return useQuery({
    queryKey: queryKeys.articles.detail(id ?? -1),
    queryFn: () => fetchArticle(id as number),
    enabled: id !== null,
    // An article that is not there stays not there: no retries on a 404.
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.status === 404) && failureCount < 3,
  });
}
