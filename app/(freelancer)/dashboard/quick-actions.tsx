import Link from "next/link";
import { cx } from "@/lib/ui/cx";

type Action = { href: string; label: string; detail: string; icon: string; badge?: string; primary?: boolean };

// Icon paths on a 24x24 grid, stroked.
const ICONS = {
  plus: "M12 5v14M5 12h14",
  voice: "M11 5L6 9H3v6h3l5 4V5zM15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13",
  inbox: "M3 13l3-8h12l3 8M3 13v6h18v-6M3 13h5l1 3h6l1-3h5",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z",
};

/**
 * The main things to do from Home, as glossy tiles in a row (like the action buttons of a wallet app).
 * A tile lifts when you point at it and opens to show one line about what it does.
 */
export function QuickActions({ unheardReplies, base = "" }: { unheardReplies: number; base?: "" | "/demo" }) {
  const badge = unheardReplies > 0 ? String(unheardReplies) : undefined;
  const panel: Action[] = [
    { href: "/invoices", label: "New invoice", detail: "Bill a client in EUR", icon: ICONS.plus, primary: true },
    { href: "/reminders", label: "Voice message", detail: "Remind, correct or claim", icon: ICONS.voice },
    {
      href: "/reminders/inbox",
      label: "Message inbox",
      detail: "Sent and received",
      icon: ICONS.inbox,
      badge,
    },
    { href: "/pay/demo", label: "See as client", detail: "Open the pay page", icon: ICONS.eye },
  ];
  // The public demo creates nothing, so it offers only places to look at.
  const demo: Action[] = [
    { href: "/demo/invoices", label: "Invoices", detail: "Sample invoices", icon: ICONS.eye, primary: true },
    { href: "/demo/reminders", label: "Message inbox", detail: "Sample messages", icon: ICONS.inbox, badge },
    { href: "/pay/demo", label: "See as client", detail: "Open the pay page", icon: ICONS.eye },
  ];
  const actions = base === "/demo" ? demo : panel;

  return (
    <nav aria-label="Quick actions">
      <ul className={cx("grid gap-2 sm:gap-4", actions.length === 3 ? "grid-cols-3" : "grid-cols-4")}>
        {actions.map((action) => (
          <li key={action.href}>
            <Link
              href={action.href}
              className={cx(
                "group glass tile-gloss relative flex h-full flex-col items-center gap-2 rounded-card px-2 pt-3 pb-3 text-center",
                "transition-[translate,box-shadow] duration-200 ease-out hover:-translate-y-1 active:translate-y-0 active:scale-[0.98]",
                "hover:shadow-[0_18px_40px_-18px_var(--glass-shadow)] focus-visible:-translate-y-1",
              )}
            >
              <span
                aria-hidden="true"
                className={cx(
                  "relative grid size-11 place-items-center rounded-2xl shadow-[inset_0_1px_0_rgb(255_255_255/0.7)] sm:size-12",
                  "transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6",
                  action.primary
                    ? "bg-linear-to-br from-brand-from to-brand-to text-[#07070c]"
                    : "bg-linear-to-br from-accent-from to-accent-to text-on-accent",
                )}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-6">
                  <path d={action.icon} />
                </svg>
                {action.badge && (
                  <span className="absolute -top-1.5 -right-1.5 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-xs font-bold text-bg">
                    {action.badge}
                  </span>
                )}
              </span>
              <span className="text-xs leading-tight font-semibold sm:text-sm">
                {action.label}
                {action.badge && <span className="sr-only">, {action.badge} new</span>}
              </span>
              {/* Opens on hover or keyboard focus (wide screens only). */}
              <span className="hidden grid-rows-[0fr] transition-[grid-template-rows] duration-200 group-hover:grid-rows-[1fr] group-focus-visible:grid-rows-[1fr] sm:grid">
                <span className="overflow-hidden text-xs text-fg-muted">{action.detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
