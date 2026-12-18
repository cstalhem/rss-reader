import { Suspense } from "react";

import { BlendIndex } from "./blend-index";

export default function Page() {
  return (
    <Suspense>
      <BlendIndex />
    </Suspense>
  );
}
