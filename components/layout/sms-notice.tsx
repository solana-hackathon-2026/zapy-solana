import { Alert } from "@/components/ui/alert";
import type { SmsStatus } from "@/lib/vonage/config";

const notices = {
  simulated: {
    tone: "info",
    title: "Text messages are simulated",
    text: "Nothing is sent. Phone verification accepts only the local test code.",
  },
  unavailable: {
    tone: "warning",
    title: "Text messages are simulated",
    text: "Nothing is sent and phone verification is turned off.",
  },
  misconfigured: {
    tone: "warning",
    title: "Text messages are not set up correctly",
    text: "Nothing is sent and phone verification is turned off.",
  },
} as const;

/**
 * Says when Vonage is not live. Renders nothing otherwise.
 * `compact` turns the expected local test mode into one small line; problems stay as alerts.
 */
export function SmsNotice({ status, compact = false }: { status: SmsStatus; compact?: boolean }) {
  if (status === "live") return null;
  if (compact && status === "simulated") {
    return (
      <p role="status" className="rounded-control border border-line px-3 py-2 text-xs text-fg-muted">
        <span className="font-semibold text-info">Test mode.</span> Text messages are simulated:
        only the local test code works.
      </p>
    );
  }
  const { tone, title, text } = notices[status];
  return (
    <Alert tone={tone} title={title}>
      {text}
    </Alert>
  );
}
