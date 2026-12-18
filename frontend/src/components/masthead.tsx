/**
 * The name of the app over a heavy line, with today's date between them from
 * 640 px. It is part of the page and scrolls away with it.
 */
export function Masthead() {
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return (
    <header className="border-rule px-space-md pt-space-md pb-space-xs border-b-2 text-center">
      <h1 className="type-masthead">The Daily Reader</h1>
      <p
        className="type-meta text-ink-soft mt-space-2xs max-sm:hidden"
        suppressHydrationWarning
      >
        {today}
      </p>
    </header>
  );
}
