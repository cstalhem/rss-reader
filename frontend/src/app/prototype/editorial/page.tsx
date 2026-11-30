import { notFound } from "next/navigation";

import { EditorialMock } from "./editorial-mock";

export default function EditorialPrototypePage() {
  // The mocks are throwaway: a production build answers this route with 404.
  // The check lives here and not in `layout.tsx`, so that a test can load the
  // page without the typefaces the layout loads.
  if (process.env.NODE_ENV === "production") notFound();
  return <EditorialMock />;
}
