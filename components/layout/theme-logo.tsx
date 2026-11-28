import { ZapyBolt, ZapyLogo } from "@/components/brand";
import { cx } from "@/lib/ui/cx";

/** The Zapy logo in the sidebar: the bolt alone when the rail is folded. */
export function ThemeLogo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cx("relative inline-flex items-center", className)}>
      {compact ? <ZapyBolt className="size-8" /> : <ZapyLogo />}
    </span>
  );
}
