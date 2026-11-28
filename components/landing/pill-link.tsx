import type { ComponentProps } from "react";
import { ButtonLink } from "@/components/ui";
import { cx } from "@/lib/ui/cx";

/** The landing page button: a full pill that shrinks slightly while pressed. */
export function PillLink({ className, ...props }: ComponentProps<typeof ButtonLink>) {
  return <ButtonLink className={cx("group rounded-full! px-6 duration-200 active:scale-[0.97]", className)} {...props} />;
}

/** Arrow of the "See more" buttons. It moves up and to the right on hover and focus. */
export function Arrow() {
  return (
    <span
      aria-hidden="true"
      className="inline-block transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1 group-focus-visible:translate-x-1 group-focus-visible:-translate-y-1"
    >
      ↗
    </span>
  );
}
