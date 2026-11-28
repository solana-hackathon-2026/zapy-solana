import { cx } from "@/lib/ui/cx";
import { ZapyMark } from "./zapy-logo";

/** A tilted, floating glass chip like the ones in wallet marketing art. Decorative. */
export function FloatingChip({
  title,
  detail,
  tax = false,
  className,
}: {
  title: string;
  detail: string;
  tax?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "glass absolute flex items-center gap-3 rounded-control px-4 py-3 text-left",
        "rotate-(--tilt) animate-[float_7s_ease-in-out_infinite]",
        className,
      )}
    >
      <ZapyMark className={cx("size-9", tax && "from-[#7fe3ff] to-[#3ec7ff]")} />
      <span className="flex flex-col leading-tight">
        <span className="text-sm text-fg-muted">{title}</span>
        <span className={cx("text-lg font-bold tabular-nums", tax && "text-tax")}>{detail}</span>
      </span>
    </div>
  );
}
