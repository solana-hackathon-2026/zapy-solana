import Link from "next/link";
import { notFound } from "next/navigation";
import { PanelNav, UserAvatar } from "@/components/layout";
import { DEMO_PANEL_USER } from "@/lib/demo/user";
import { panelUser } from "@/lib/ui/panel-user";

// Made-up people and numbers.
const VIEWS = {
  named: panelUser({ displayName: "Sample Freelancer", phone: "+34600000123" }),
  long: panelUser({ displayName: "Maximiliana Fernanda de la Torre Villanueva", phone: "+34600000123" }),
  unnamed: panelUser({ phone: "+34600000123" }),
  unavailable: panelUser(),
  demo: DEMO_PANEL_USER,
};

/** The sidebar and the avatar for each kind of user, without signing in. Development only. */
export default async function PanelUserPreviewPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view = "named" } = await searchParams;
  const user = VIEWS[view as keyof typeof VIEWS] ?? VIEWS.named;

  return (
    <>
      <PanelNav user={user} demo={view === "demo"} />
      <main className="flex flex-col gap-4 p-4 md:pl-[calc(var(--nav-width)+var(--spacing)*8)]">
        <p className="font-bold">Panel user preview (sample data; the menu links open the real screens)</p>
        <nav aria-label="Preview views" className="flex flex-wrap gap-3">
          {Object.keys(VIEWS).map((name) => (
            <Link key={name} href={`/dev/panel-user?view=${name}`} className="inline-flex min-h-touch items-center underline">
              {name}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <UserAvatar name={user.name} small />
          <span className="text-sm text-fg-muted">The avatar in the top bar on phones.</span>
        </div>
      </main>
    </>
  );
}
