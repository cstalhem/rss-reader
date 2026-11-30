"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { MockBar } from "./mock-bar";
import { DIRECTIONS, VIEWS, type ViewId } from "./registry";

function EditorialMockView() {
  const router = useRouter();
  // The URL holds every choice, so a reload or a shared link keeps it.
  const searchParams = useSearchParams();

  const direction = DIRECTIONS[0];
  const view: ViewId =
    VIEWS.find(({ id }) => id === searchParams.get("view"))?.id ?? "list";
  const View = view === "feeds" ? direction.Feeds : direction.List;

  function selectView(id: string) {
    const params = new URLSearchParams(searchParams);
    params.set("view", id);
    router.replace(`?${params}`, { scroll: false });
  }

  return (
    <div className="editorial-mock" data-direction={direction.id}>
      <View />
      <MockBar
        directionName={direction.name}
        view={view}
        onViewChange={selectView}
      />
    </div>
  );
}

export function EditorialMock() {
  return (
    // A production build fails on a page that reads the URL's query outside a
    // Suspense boundary. On the dev server nothing suspends.
    <Suspense>
      <EditorialMockView />
    </Suspense>
  );
}
