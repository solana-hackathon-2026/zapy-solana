import { GlassCard, Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Loading your invoices</span>
      <Skeleton className="h-9 w-40" />
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((card) => (
          <GlassCard key={card} className="flex flex-col gap-3">
            <Skeleton />
            <Skeleton />
          </GlassCard>
        ))}
      </div>
      <GlassCard className="flex flex-col gap-4">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </GlassCard>
    </div>
  );
}
