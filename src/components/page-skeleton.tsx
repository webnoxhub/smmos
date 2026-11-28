export function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-5" aria-busy="true">
      <div className="h-7 w-48 rounded-lg bg-border/60" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl bg-border/40" />)}
      </div>
      <div className="h-48 rounded-2xl bg-border/40" />
    </div>
  );
}
