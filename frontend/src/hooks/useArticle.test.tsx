import { QueryClient } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { useArticle } from "@/hooks/useArticle";
import { createWrapper, renderHook, waitFor } from "@/test/utils";
import { mockArticleDetail } from "@/test/mocks/handlers/articles";
import { server } from "@/test/mocks/server";

describe("useArticle", () => {
  it("returns the article detail from the API", async () => {
    const { result } = renderHook(() => useArticle(1), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(mockArticleDetail);
  });

  it("does not fetch when id is null", () => {
    const { result } = renderHook(() => useArticle(null), {
      wrapper: createWrapper(),
    });

    expect(result.current.isPending).toBe(true);
    expect(result.current.fetchStatus).toBe("idle");
  });

  it("asks once for an article that does not exist, however the client retries", async () => {
    let asked = 0;
    server.use(
      http.get("/api/articles/:id", () => {
        asked += 1;
        return HttpResponse.json({ detail: "Not found" }, { status: 404 });
      }),
    );
    const client = new QueryClient({
      defaultOptions: { queries: { retry: 3, retryDelay: 1 } },
    });
    const { result } = renderHook(() => useArticle(999), {
      wrapper: createWrapper(client),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(asked).toBe(1);
  });
});
