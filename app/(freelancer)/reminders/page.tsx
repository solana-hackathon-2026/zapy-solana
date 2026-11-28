"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout";
import { Alert, Badge, Button, GlassCard, Select, TextField } from "@/components/ui";
import { MESSAGE_KINDS, type MessageKind } from "@/lib/elevenlabs/reminder";
import { MAX_SPEED, MIN_SPEED, TONES, VOICES } from "@/lib/elevenlabs/voices";
import { cx } from "@/lib/ui/cx";

type Preview = {
  text: string;
  translation: string | null;
  mode: "live" | "simulated";
  audioBase64: string | null;
  usedDefaultVoice?: boolean;
};

const LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
  { value: "fr", label: "Français" },
  { value: "de", label: "Deutsch" },
  { value: "it", label: "Italiano" },
  { value: "pt", label: "Português" },
];
// What each kind of message is for, shown under the picker.
const KINDS: Record<MessageKind, { label: string; help: string }> = {
  reminder: { label: "Payment reminder", help: "The invoice is due soon or overdue." },
  correction: { label: "Corrected invoice", help: "You fixed a mistake and the client should know what changed." },
  claim: { label: "Payment claim", help: "Something is wrong with the payment: missing, short, or paid twice." },
};
const REASON_LABELS: Record<string, string> = {
  due_soon: "Due soon",
  overdue: "Overdue",
  amount: "The amount was wrong",
  details: "The client's company details were wrong",
  description: "The work description was wrong",
  not_received: "Payment not received",
  partial: "Paid less than the invoice",
  duplicate: "Paid twice (refund)",
};

const VOICE_OPTIONS = VOICES.map((v) => ({ value: v.id, label: v.label }));
const TONE_OPTIONS = Object.entries(TONES).map(([value, t]) => ({ value, label: t.label }));

// Demo values until invoices (#8) exist. Later this page opens from an invoice.
const DEMO = {
  clientName: "Anna",
  freelancerName: "Michella",
  invoiceNumber: "2026-014",
  amount: "250.00",
  dueDate: "2026-11-20",
  language: "es",
  ownLanguage: "en",
  kind: "reminder" as MessageKind,
  reason: "overdue",
  voiceId: VOICES[0].id as string,
  tone: "friendly",
  speed: "1",
};

// Turns the ElevenLabs answer into a sentence a person can act on.
function voiceErrorMessage(httpStatus: number | null, reason: string): string {
  const why: Record<string, string> = {
    invalid_api_key: "The API key is wrong. Check ELEVENLABS_API_KEY in .env.local and restart npm run dev.",
    missing_permissions: "The API key is not allowed to use Text to Speech. Edit the key in ElevenLabs and turn that permission on.",
    quota_exceeded: "Your ElevenLabs credits are used up for this month.",
    voice_not_found: "This voice is not in your ElevenLabs account. Add it in ElevenLabs or pick another voice.",
    too_many_concurrent_requests: "ElevenLabs is busy. Wait a few seconds and try again.",
    system_busy: "ElevenLabs is busy. Wait a few seconds and try again.",
    detected_unusual_activity: "ElevenLabs blocked the request for unusual activity. Check your account email.",
    network_error: "Could not reach ElevenLabs. Check your internet connection.",
  };
  const fallback =
    httpStatus === 401
      ? why.invalid_api_key
      : httpStatus === 429
        ? why.system_busy
        : "ElevenLabs refused the request. See the Terminal running npm run dev for details.";
  return `${why[reason] ?? fallback} (${httpStatus ?? "no answer"}: ${reason})`;
}

// The last form and preview stay in this browser tab, so they are still here
// after you visit another page of the panel and come back.
const STORAGE_KEY = "zapy:voice-message";

export default function Page() {
  const [form, setForm] = useState(DEMO);
  const [preview, setPreview] = useState<Preview | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore once after the first render
      if (saved?.form) setForm({ ...DEMO, ...saved.form });
      if (saved?.preview) setPreview(saved.preview);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ form, preview }));
    } catch {
      // Storage full or blocked: the page still works, it just forgets on navigation.
    }
  }, [form, preview]);
  const [approved, setApproved] = useState(false);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (key: keyof typeof DEMO) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value });
  const pickKind = (kind: MessageKind) =>
    setForm({ ...form, kind, reason: MESSAGE_KINDS[kind][MESSAGE_KINDS[kind].length - 1] });
  const reasonOptions = MESSAGE_KINDS[form.kind].map((value) => ({ value, label: REASON_LABELS[value] }));

  async function generate() {
    setLoading(true);
    setError("");
    setPreview(null);
    setApproved(false);
    setSent(false);
    const response = await fetch("/api/reminders/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        amountEurCents: Math.round(Number(form.amount) * 100),
        speed: Number(form.speed),
      }),
    });
    const data = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(data.code === "VOICE_UNAVAILABLE" ? voiceErrorMessage(data.httpStatus, data.reason) : "Check the fields.");
      return;
    }
    setPreview(data);
  }

  return (
    <>
      <PageHeader
        title="Voice messages"
        description="Tell a client about a payment in their own language, as a short voice note. You read the translation and listen before anything is sent."
      />

      <GlassCard as="section" className="flex flex-col gap-3">
        <p className="text-sm font-medium">What is this message about?</p>
        <div role="radiogroup" aria-label="Message type" className="grid gap-2 sm:grid-cols-3">
          {(Object.keys(KINDS) as MessageKind[]).map((kind) => (
            <button
              key={kind}
              type="button"
              role="radio"
              aria-checked={form.kind === kind}
              onClick={() => pickKind(kind)}
              className={cx(
                "glass flex min-h-touch flex-col items-start gap-1 rounded-control border p-3 text-left transition",
                form.kind === kind ? "border-accent font-semibold" : "border-transparent hover:bg-hover",
              )}
            >
              {KINDS[kind].label}
              <span className="text-xs font-normal text-fg-muted">{KINDS[kind].help}</span>
            </button>
          ))}
        </div>
      </GlassCard>

      <GlassCard as="section" className="grid gap-4 md:grid-cols-2">
        <Select label="Reason" options={reasonOptions} value={form.reason} onChange={set("reason")} className="md:col-span-2" />
        <TextField label="Client" value={form.clientName} onChange={set("clientName")} />
        <TextField label="Your name" value={form.freelancerName} onChange={set("freelancerName")} />
        <TextField label="Invoice number" value={form.invoiceNumber} onChange={set("invoiceNumber")} />
        <TextField label="Amount" type="number" step="0.01" suffix="EUR" value={form.amount} onChange={set("amount")} />
        <TextField label="Due date" type="date" value={form.dueDate} onChange={set("dueDate")} />
        <Select label="Client language" options={LANGUAGE_OPTIONS} value={form.language} onChange={set("language")} />
        <Select label="Your language" options={LANGUAGE_OPTIONS} value={form.ownLanguage} onChange={set("ownLanguage")} />
        <Select label="Voice" options={VOICE_OPTIONS} value={form.voiceId} onChange={set("voiceId")} />
        <Select label="Tone" options={TONE_OPTIONS} value={form.tone} onChange={set("tone")} />
        <label className="flex flex-col gap-2 md:col-span-2">
          <span className="text-sm font-medium">Speed: {Number(form.speed).toFixed(2)}×</span>
          <input
            type="range"
            min={MIN_SPEED}
            max={MAX_SPEED}
            step="0.05"
            value={form.speed}
            onChange={set("speed")}
          />
        </label>
        <div className="md:col-span-2">
          <Button onClick={generate} loading={loading}>
            {loading ? "Generating..." : "Generate preview"}
          </Button>
        </div>
      </GlassCard>

      {error && <Alert tone="error">{error}</Alert>}

      {preview && (
        <GlassCard as="section" className="flex flex-col gap-4">
          <div>
            {preview.mode === "simulated" ? (
              <Badge tone="warning">Simulated: no ElevenLabs key, no audio</Badge>
            ) : (
              <Badge tone="success">Live: ElevenLabs voice</Badge>
            )}
          </div>
          {preview.usedDefaultVoice && (
            <Alert tone="info">
              That voice is not in your ElevenLabs account, so the default voice ({VOICES[0].label}) was used.
            </Alert>
          )}
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">What the client hears</p>
            <p className="italic">“{preview.text}”</p>
          </div>
          {preview.translation && (
            <div className="flex flex-col gap-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">In your language</p>
              <p className="text-fg-muted">“{preview.translation}”</p>
            </div>
          )}
          {preview.audioBase64 && (
            <audio controls src={`data:audio/mpeg;base64,${preview.audioBase64}`} className="w-full" />
          )}
          <label className="flex min-h-touch items-center gap-3">
            <input type="checkbox" className="size-5" checked={approved} onChange={(e) => setApproved(e.target.checked)} />
            I listened to it and it is correct
          </label>
          <div>
            <Button disabled={!approved || sent} onClick={() => setSent(true)}>
              Send to client
            </Button>
          </div>
          {sent && (
            <Alert tone="success" title="Marked as sent">
              Real sending is simulated until Vonage Messages is built.
            </Alert>
          )}
        </GlassCard>
      )}
    </>
  );
}
