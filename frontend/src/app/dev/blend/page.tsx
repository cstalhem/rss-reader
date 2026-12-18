import { Suspense } from "react";

import { BlendHome } from "./blend-home";

export default function Page() {
  return (
    <Suspense>
      <BlendHome />
    </Suspense>
  );
}
