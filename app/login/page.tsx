import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ZapyLogo } from "@/components/brand";
import { SmsNotice } from "@/components/layout/sms-notice";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { allowedPrefixes } from "@/lib/auth/identity";
import { getFreelancerId } from "@/lib/auth/session";
import { smsStatus } from "@/lib/vonage";
import { LoginHero } from "./hero";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getFreelancerId()) redirect("/dashboard");

  return (
    // Phones: logo, a short hero, the form. Wide screens: form on the left, hero on the right.
    <div className="grid flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_1fr] gap-4 p-4 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-8">
      <header className="flex items-center justify-between lg:px-4">
        <Link href="/" aria-label="Zapy home page" className="inline-flex min-h-touch items-center rounded-button">
          <ZapyLogo />
        </Link>
        {/* Phones. On wide screens the button sits on the hero, in the top right corner. */}
        <div className="lg:hidden">
          <ThemeToggle />
        </div>
      </header>
      <div className="relative lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <LoginHero />
        <div data-theme="dark" className="absolute top-4 right-4 hidden lg:block">
          <ThemeToggle />
        </div>
      </div>
      <main className="mx-auto flex w-full max-w-md flex-col justify-start gap-4 py-2 lg:justify-center lg:pb-12">
        <LoginForm prefixes={allowedPrefixes(process.env)} />
        <SmsNotice status={smsStatus()} compact />
      </main>
    </div>
  );
}
