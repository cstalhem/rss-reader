import { Suspense } from "react";

import { IndexPage } from "@/components/index-page";

export default function Index() {
  // useSearchParams (the scope to return to lives in the address) needs a
  // Suspense boundary so the page can still be prerendered.
  return (
    <Suspense>
      <IndexPage />
    </Suspense>
  );
}
