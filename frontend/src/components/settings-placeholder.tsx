/** Shared "coming soon" body for settings sections not yet built out. */
export function SettingsPlaceholder({
  title,
  blurb,
}: {
  title: string;
  blurb: string;
}) {
  return (
    <div className="gap-space-md flex flex-col">
      <h2 className="type-title">{title}</h2>
      <div className="border-rule-soft bg-tint-soft rounded-corner gap-space-xs px-space-lg py-space-3xl flex flex-col items-center justify-center border border-dashed text-center">
        <span className="text-ink-soft type-meta">Coming soon</span>
        <span className="text-ink-soft type-meta max-w-sm">{blurb}</span>
      </div>
    </div>
  );
}
