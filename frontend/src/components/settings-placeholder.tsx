/** Shared "coming soon" body for settings sections not yet built out. */
export function SettingsPlaceholder({
  title,
  blurb,
}: {
  title: string;
  blurb: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="type-title">{title}</h2>
      <div className="border-rule/60 bg-tint/20 rounded-corner flex flex-col items-center justify-center gap-2 border border-dashed px-6 py-16 text-center">
        <span className="text-ink-soft type-meta">Coming soon</span>
        <span className="text-ink-soft type-meta max-w-sm">{blurb}</span>
      </div>
    </div>
  );
}
