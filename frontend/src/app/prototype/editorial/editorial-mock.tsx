"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { MockBar } from "./mock-bar";
import { DIRECTIONS, PAIRINGS, VIEWS, type ViewId } from "./registry";

function EditorialMockView() {
  const router = useRouter();
  // The URL holds every choice, so a reload or a shared link keeps it.
  const searchParams = useSearchParams();

  const direction =
    DIRECTIONS.find(({ id }) => id === searchParams.get("direction")) ??
    DIRECTIONS[0];
  const pairingId =
    PAIRINGS.find(({ id }) => id === searchParams.get("pairing"))?.id ??
    direction.pairing;
  const view: ViewId =
    VIEWS.find(({ id }) => id === searchParams.get("view"))?.id ?? "list";
  const View = view === "feeds" ? direction.Feeds : direction.List;

  function setParam(name: string, id: string) {
    const params = new URLSearchParams(searchParams);
    params.set(name, id);
    // A direction opens in its own pairing, not in the one chosen for the
    // last direction. The view and the open article are kept, so the same
    // page can be compared across directions.
    if (name === "direction") params.delete("pairing");
    router.replace(`?${params}`, { scroll: false });
  }

  return (
    // Direction and pairing are separate attributes: a direction's token block
    // sets colours and sizes, a pairing's sets only the typefaces (#152 D5).
    <div
      className="editorial-mock"
      data-direction={direction.id}
      data-pairing={pairingId}
    >
      <View />
      <MockBar
        directionId={direction.id}
        onDirectionChange={(id) => setParam("direction", id)}
        pairingId={pairingId}
        onPairingChange={(id) => setParam("pairing", id)}
        view={view}
        onViewChange={(id) => setParam("view", id)}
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
