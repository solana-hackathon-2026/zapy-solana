import { initials } from "@/lib/demo/user";
import { cx } from "@/lib/ui/cx";

type Props = { name: string | null; small?: boolean; className?: string };

/** A round badge with the user's initials, in the brand gradient. Without a name, a person icon. */
export function UserAvatar({ name, small = false, className }: Props) {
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
      {name ? (
        initials(name)
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5">
          <path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20a7.5 7.5 0 0115 0" />
        </svg>
      )}
    </span>
  );
}
