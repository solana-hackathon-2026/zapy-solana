import { ZapyLogo } from "@/components/brand";
import { GlassCard } from "@/components/ui";

export default function PayNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-4 p-6">
      <ZapyLogo tagline="Secure payment" />
      <GlassCard as="section" className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">Payment link not found</h1>
        <p className="text-fg-muted">Check the link, or ask the person who sent it for a new one.</p>
      </GlassCard>
    </main>
  );
}
