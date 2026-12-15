export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">Memuat…</span>
      <div className="h-8 w-56 animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-36 animate-pulse rounded-3xl bg-muted" />)}</div>
    </div>
  );
}
