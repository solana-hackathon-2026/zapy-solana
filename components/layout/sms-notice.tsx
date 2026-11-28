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

/** Says when Vonage is not live. Renders nothing otherwise. */
export function SmsNotice({ status }: { status: SmsStatus }) {
  if (status === "live") return null;
  const { tone, title, text } = notices[status];
  return (
    <Alert tone={tone} title={title}>
      {text}
    </Alert>
  );
}
