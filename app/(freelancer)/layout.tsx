import { connection } from "next/server";
import { PanelNav, SmsNotice } from "@/components/layout";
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
      <PanelNav />
      <div className="pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+var(--spacing)*4)] md:pb-0 md:pl-[calc(var(--spacing-sidebar)+var(--spacing)*4)]">
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 outline-none md:p-8"
        >
          <CurrentSmsNotice />
          {children}
        </main>
      </div>
    </>
  );
}
