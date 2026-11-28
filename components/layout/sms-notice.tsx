import { Alert } from "@/components/ui/alert";
import type { SmsStatus } from "@/lib/vonage/config";

const notices = {
  simulated: {
    tone: "info",
    short: "Text messages simulated",
    title: "Text messages are simulated",
    text: "Nothing is sent. Phone verification accepts only the local test code.",
  },
  unavailable: {
    tone: "warning",
    short: "Text messages simulated",
    title: "Text messages are simulated",
    text: "Nothing is sent and phone verification is turned off.",
  },
  misconfigured: {
    tone: "warning",
    short: "Text messages not set up",
    title: "Text messages are not set up correctly",
    text: "Nothing is sent and phone verification is turned off.",
  },
} as const;

const compactTones = { info: "text-info", warning: "text-warning" } as const;

/**
 * Says when Vonage is not live. Renders nothing otherwise.
 * `compact` is one short line in brackets for the page title bar; the full sentence is in the
 * tooltip and is read by screen readers.
 */
export function SmsNotice({ status, compact = false }: { status: SmsStatus; compact?: boolean }) {
  if (status === "live") return null;
  const { tone, title, text, short } = notices[status];
  if (compact) {
    return (
      <span role="status" title={`${title}. ${text}`} className={`text-sm font-medium ${compactTones[tone]}`}>
        <span aria-hidden="true">({short})</span>
        <span className="sr-only">
          {title}. {text}
        </span>
      </span>
    );
  }
  return (
    <Alert tone={tone} title={title}>
      {text}
    </Alert>
  );
}
