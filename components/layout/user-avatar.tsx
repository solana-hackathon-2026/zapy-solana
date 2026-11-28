import { DEMO_USER, initials } from "@/lib/demo/user";
import { cx } from "@/lib/ui/cx";

/** A round badge with the user's initials, in the brand gradient. */
export function UserAvatar({ small = false, className }: { small?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "grid shrink-0 place-items-center rounded-full bg-linear-to-br from-brand-from to-brand-to",
        small ? "size-9 text-xs" : "size-10 text-sm",
        "font-bold tracking-wide text-[#07070c] shadow-[inset_0_1px_0_rgb(255_255_255/0.6)] ring-2 ring-white/70",
        className,
      )}
    >
      {initials(DEMO_USER.name)}
    </span>
  );
}
