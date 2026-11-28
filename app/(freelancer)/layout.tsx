import Link from "next/link";
import { connection } from "next/server";
import { ZapyLogo } from "@/components/brand";
import { PanelNav, SmsNotice, ThemeToggle } from "@/components/layout";
import { buttonStyles } from "@/components/ui";
import { requireFreelancer } from "@/lib/auth/session";
import { smsStatus } from "@/lib/vonage";

/** Reads the environment on each request, not once at build time. */
async function CurrentSmsNotice() {
  await connection();
  return <SmsNotice status={smsStatus()} />;
}

export default async function FreelancerLayout({ children }: { children: React.ReactNode }) {
  await requireFreelancer();

  return (
    <>
      <a
        href="#main"
        className={buttonStyles({
          // Off screen until it receives keyboard focus.
          className: "fixed top-2 left-2 z-20 -translate-y-24 focus:translate-y-0",
        })}
      >
        Skip to content
      </a>
      {/* Phones: the logo sits in a small glass bar at the top (the sidebar shows it from md up). */}
      <header className="glass sticky top-2 z-10 mx-2 mt-2 flex items-center justify-between rounded-card px-4 py-2 md:hidden">
        <Link href="/" className="inline-flex min-h-touch items-center rounded-button">
          <ZapyLogo />
        </Link>
        <ThemeToggle />
      </header>
      <PanelNav />
      <div className="pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing)*4)] md:pb-0 md:pl-[calc(var(--nav-width)+var(--spacing)*4)] md:transition-[padding] md:duration-300">
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 outline-none md:p-8"
        >
          {/* Wide screens: top right. Phones have it in the logo bar above. */}
          <div className="-mb-4 hidden justify-end md:flex">
            <ThemeToggle />
          </div>
          <CurrentSmsNotice />
          {children}
        </main>
      </div>
    </>
  );
}
