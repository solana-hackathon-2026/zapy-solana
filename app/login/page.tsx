import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SmsNotice } from "@/components/layout/sms-notice";
import { GlassCard } from "@/components/ui/glass-card";
import { allowedPrefixes } from "@/lib/auth/identity";
import { getFreelancerId } from "@/lib/auth/session";
import { smsStatus } from "@/lib/vonage";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getFreelancerId()) redirect("/dashboard");

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4 md:p-8">
      <h1 className="text-3xl font-semibold">Sign in to Zapy</h1>
      <p className="text-fg-muted">We send a code to your phone. No password needed.</p>
      <SmsNotice status={smsStatus()} />
      <GlassCard>
        <LoginForm prefixes={allowedPrefixes(process.env)} />
      </GlassCard>
    </main>
  );
}
