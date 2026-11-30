"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { MockBar } from "./mock-bar";
import { DIRECTIONS, PAIRINGS } from "./registry";

function EditorialMockView() {
  const router = useRouter();
  // The URL holds every choice, so a reload or a shared link keeps it.
  const searchParams = useSearchParams();

  const direction = DIRECTIONS[0];
  const pairing =
    PAIRINGS.find(({ id }) => id === searchParams.get("pairing")) ??
    direction.pairing;
  const List = direction.List;

  function selectPairing(id: string) {
    const params = new URLSearchParams(searchParams);
    params.set("pairing", id);
    router.replace(`?${params}`, { scroll: false });
  }

  return (
    // Direction and pairing are separate attributes: a direction's token block
    // sets colours and sizes, a pairing's sets only the typefaces (#152 D5).
    <div
      className="editorial-mock"
      data-direction={direction.id}
      data-pairing={pairing.id}
    >
      <List />
      <MockBar
        directionName={direction.name}
        pairingId={pairing.id}
        onPairingChange={selectPairing}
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
