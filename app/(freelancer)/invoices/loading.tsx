import { GlassCard, Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Loading invoices</span>
      <Skeleton className="h-9 w-40" />
      <GlassCard className="flex flex-col gap-4">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </GlassCard>
    </div>
  );
}
