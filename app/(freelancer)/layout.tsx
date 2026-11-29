import Link from "next/link";
import { connection } from "next/server";
import { ZapyLogo } from "@/components/brand";
import { PanelNav, SmsStatusProvider, ThemeToggle, UserAvatar } from "@/components/layout";
import { buttonStyles } from "@/components/ui";
import { requireFreelancer } from "@/lib/auth/session";
import { getPanelUser } from "@/lib/settings/panel-user";
import { smsStatus } from "@/lib/vonage";

/** Reads the text message status on each request (not once at build time) for the page title bars. */
async function WithSmsStatus({ children }: { children: React.ReactNode }) {
  await connection();
  return <SmsStatusProvider status={smsStatus()}>{children}</SmsStatusProvider>;
}

export default async function FreelancerLayout({ children }: { children: React.ReactNode }) {
  const account = await requireFreelancer();
  const user = await getPanelUser(account);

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
        <Link href="/dashboard" className="inline-flex min-h-touch items-center rounded-button">
          <ZapyLogo />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <UserAvatar name={user.name} small />
        </div>
      </header>
      <PanelNav user={user} />
      <div className="pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing)*4)] md:pb-0 md:pl-[calc(var(--nav-width)+var(--spacing)*4)]">
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 outline-none md:p-8"
        >
          {/* Wide screens: top right. Phones have it in the logo bar above. */}
          <div className="-mb-4 hidden justify-end md:flex">
            <ThemeToggle />
          </div>
          <WithSmsStatus>{children}</WithSmsStatus>
        </main>
      </div>
    </>
  );
}
