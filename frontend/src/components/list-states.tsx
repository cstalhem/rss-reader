interface ErrorStateProps {
  message: string;
}

export function ErrorState({ message }: ErrorStateProps) {
  return (
    <div className="p-space-xl flex h-full items-center justify-center">
      <p className="text-ink-soft type-meta">{message}</p>
    </div>
  );
}
