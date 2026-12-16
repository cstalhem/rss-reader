import { Suspense } from "react";

import { HomeShell } from "@/components/home-shell";

export default function Home() {
  // useSearchParams (the scope lives in the address) needs a Suspense boundary
  // so the page can still be prerendered.
  return (
    <Suspense>
      <HomeShell />
    </Suspense>
  );
}
