"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/layout";
import { Alert, Badge, Button, ButtonLink, GlassCard, Select, TextField } from "@/components/ui";
import { MESSAGE_KINDS, type MessageKind } from "@/lib/elevenlabs/reminder";
import { MAX_SPEED, MIN_SPEED, TONES, VOICES } from "@/lib/elevenlabs/voices";
import {
  ALL_DONE,
  CREATE_STEP,
  detailsProblem,
  furthestWithoutPreview,
  LIMITS,
  nextStep,
} from "@/lib/reminders/wizard";
import { usePathname } from "next/navigation";
import { canUseBrowserVoice, speakWithBrowser, stopBrowserVoice } from "@/lib/reminders/browser-voice";
import { cx } from "@/lib/ui/cx";

type Preview = {
  text: string;
  translation: string | null;
  mode: "live" | "simulated";
  audioBase64: string | null;
  usedDefaultVoice?: boolean;
  simulatedReason?: "no_key" | "production" | "demo" | "error";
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
    timeout: "ElevenLabs took too long to answer. Try again in a moment.",
  };
  const fallback =
    httpStatus === 401
      ? why.invalid_api_key
      : httpStatus === 429
        ? why.system_busy
        : "ElevenLabs refused the request. See the Terminal running npm run dev for details.";
  return `${why[reason] ?? fallback} (${httpStatus ?? "no answer"}: ${reason})`;
}

// The last form, step and preview stay in this browser tab, so they are still here
// after you visit another page of the panel and come back.
const STORAGE_KEY = "zapy:voice-message";
/** The server gives up on ElevenLabs after 20 seconds; the page waits a little longer. */
const TIMEOUT_MS = 25_000;

type Form = typeof DEMO;

const languageLabel = (code: string) => LANGUAGE_OPTIONS.find((o) => o.value === code)?.label ?? code;
const voiceLabel = (id: string) => VOICE_OPTIONS.find((o) => o.value === id)?.label.split(" (")[0] ?? id;
const toneLabel = (key: string) => TONE_OPTIONS.find((o) => o.value === key)?.label ?? key;
const dateLabel = (iso: string) =>
  iso ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(`${iso}T12:00:00`)) : "";

export default function Page() {
  // The public demo shows this same page under /demo: the text only, no audio, and nothing is sent.
  const demo = usePathname().startsWith("/demo");
  const storageKey = demo ? `${STORAGE_KEY}:demo` : STORAGE_KEY;
  const [form, setForm] = useState<Form>(DEMO);
  const [preview, setPreview] = useState<Preview | null>(null);
  // The open step, and the furthest step reached. Steps before it are done and fold into one line.
  const [step, setStep] = useState(0);
  const [furthest, setFurthest] = useState(0);
  const [approved, setApproved] = useState(false);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [speaking, setSpeaking] = useState(false);
  // Stop the browser voice when leaving the page.
  useEffect(() => stopBrowserVoice, []);
  // The running preview request, so a change to the form can cancel it.
  const requestRef = useRef<AbortController | null>(null);
  // Nothing is saved before the saved state was read. Otherwise the first save writes the demo
  // values over it, and React Strict Mode (which runs effects twice) restores those instead.
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
      /* eslint-disable react-hooks/set-state-in-effect -- restore once after the first render */
      if (saved?.form) setForm({ ...DEMO, ...saved.form });
      if (saved?.preview) setPreview(saved.preview);
      if (typeof saved?.step === "number") setStep(saved.step);
      if (typeof saved?.furthest === "number") setFurthest(saved.furthest);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {}
    setRestored(true);
  }, [storageKey]);

  useEffect(() => {
    if (!restored) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ form, preview, step, furthest }));
    } catch {
      // Storage full or blocked: the page still works, it just forgets on navigation.
    }
  }, [storageKey, restored, form, preview, step, furthest]);

  // A change to the form, or leaving the page, cancels a running request.
  useEffect(() => () => requestRef.current?.abort(), [form]);

  /** Every change to the message throws away the old preview and its approval. */
  function update(patch: Partial<Form>) {
    setForm((current) => ({ ...current, ...patch }));
    setPreview(null);
    setFurthest(furthestWithoutPreview);
    setApproved(false);
    setSent(false);
    setError("");
    setLoading(false);
  }
  const set = (key: keyof Form) => (e: { target: { value: string } }) => update({ [key]: e.target.value });

  /**
   * Closes this step and opens the next one, or jumps back to where you were before editing.
   * Pass what changed in this same click, because state set a moment ago is not read back yet.
   */
  function next(from: number, changed: { hasReason?: boolean; hasPreview?: boolean } = {}) {
    const target = nextStep(from, furthest, {
      hasReason: changed.hasReason ?? !!form.reason,
      hasPreview: changed.hasPreview ?? !!preview,
    });
    setStep(target);
    setFurthest((current) => Math.max(current, target));
  }
  const edit = (index: number) => setStep(index);

  // A new message type has other reasons, so nothing is picked for you: the Reason step opens.
  const pickKind = (kind: MessageKind) => {
    if (kind === form.kind) return next(0);
    update({ kind, reason: "" });
    next(0, { hasReason: false, hasPreview: false });
  };
  const pickReason = (reason: string) => {
    if (reason === form.reason) return next(1);
    update({ reason });
    next(1, { hasReason: true, hasPreview: false });
  };
  const reasonOptions = MESSAGE_KINDS[form.kind].map((value) => ({ value, label: REASON_LABELS[value] }));
  const problem = detailsProblem(form);

  async function generate() {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    const timer = setTimeout(() => controller.abort("timeout"), TIMEOUT_MS);
    setLoading(true);
    setError("");
    setPreview(null);
    stopBrowserVoice();
    setSpeaking(false);
    setApproved(false);
    setSent(false);
    try {
      const response = await fetch("/api/reminders/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          amountEurCents: Math.round(Number(form.amount) * 100),
          speed: Number(form.speed),
          demo,
        }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) {
        if (data?.code === "VOICE_UNAVAILABLE" && data.text) {
          // ElevenLabs failed, but the text is ready: keep going with the browser voice.
          setPreview({ text: data.text, translation: null, mode: "simulated", audioBase64: null, simulatedReason: "error" });
          setFurthest(ALL_DONE);
          setStep(ALL_DONE);
        }
        setError(
          data?.code === "VOICE_UNAVAILABLE"
            ? voiceErrorMessage(data.httpStatus, data.reason)
            : data?.code === "INVALID_INPUT"
              ? "Some fields are not valid. Open the earlier steps and check them."
              : `The server could not build the message (${response.status}). See the Terminal running npm run dev.`,
        );
        return;
      }
      setPreview(data);
      setFurthest(ALL_DONE);
      setStep(ALL_DONE); // every step folds away, the message stays
    } catch {
      if (controller.signal.reason === "timeout") {
        setError("No answer after 25 seconds. Check your connection and try again.");
      } else if (!controller.signal.aborted) {
        setError("Could not reach Zapy. Is npm run dev still running?");
      }
      // Aborted because the form changed: nothing to show.
    } finally {
      clearTimeout(timer);
      if (requestRef.current === controller) {
        requestRef.current = null;
        setLoading(false);
      }
    }
  }

  const summaries = [
    KINDS[form.kind].label,
    REASON_LABELS[form.reason] ?? "Not picked",
    `${form.clientName} · ${form.invoiceNumber} · €${Number(form.amount || 0).toFixed(2)} · due ${dateLabel(form.dueDate)}`,
    `${languageLabel(form.language)} · ${voiceLabel(form.voiceId)} · ${toneLabel(form.tone)} · ${Number(form.speed).toFixed(2)}×`,
    preview ? "Message ready" : "",
  ];

  return (
    <>
      <PageHeader
        title="New voice message"
        description="Tell a client about a payment in their own language. Go step by step; you read the translation and listen before anything is sent."
      />

      <GlassCard as="section" aria-label="Steps" className="p-3 md:p-4">
        <ol className="flex flex-col">
          <Step
            index={0}
            title="What is it about?"
            open={step === 0}
            done={furthest > 0}
            summary={summaries[0]}
            onEdit={edit}
          >
            <div role="radiogroup" aria-label="Message type" className="grid gap-2 sm:grid-cols-3">
              {(Object.keys(KINDS) as MessageKind[]).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  role="radio"
                  aria-checked={form.kind === kind}
                  onClick={() => pickKind(kind)}
                  className={cx(
                    "glass relative flex min-h-touch flex-col items-start gap-0.5 rounded-control border px-3 py-2 text-left text-sm transition",
                    form.kind === kind ? "border-accent font-semibold" : "border-transparent hover:bg-hover",
                  )}
                >
                  {KINDS[kind].label}
                  <span className="text-xs font-normal text-fg-muted">{KINDS[kind].help}</span>
                </button>
              ))}
            </div>
          </Step>

          <Step index={1} title="Reason" open={step === 1} done={furthest > 1 && !!form.reason} summary={summaries[1]} onEdit={edit}>
            <div role="radiogroup" aria-label="Reason" className="flex flex-wrap gap-2">
              {reasonOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={form.reason === option.value}
                  onClick={() => pickReason(option.value)}
                  className={cx(
                    "relative min-h-touch rounded-full border px-4 text-sm transition",
                    form.reason === option.value
                      ? "glass-raised border-accent font-semibold"
                      : "border-control-line bg-control hover:bg-hover",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </Step>

          <Step
            index={2}
            title="Invoice details"
            open={step === 2}
            done={furthest > 2}
            summary={summaries[2]}
            onEdit={edit}
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <TextField label="Client" maxLength={LIMITS.name} value={form.clientName} onChange={set("clientName")} />
              <TextField label="Your name" maxLength={LIMITS.name} value={form.freelancerName} onChange={set("freelancerName")} />
              <TextField
                label="Invoice number"
                maxLength={LIMITS.invoiceNumber}
                value={form.invoiceNumber}
                onChange={set("invoiceNumber")}
              />
              <TextField label="Amount" type="number" min="0.01" max="1000000" step="0.01" suffix="EUR" value={form.amount} onChange={set("amount")} />
              <TextField label="Due date" type="date" value={form.dueDate} onChange={set("dueDate")} />
            </div>
            <StepFooter onNext={() => next(2)} disabledReason={problem} />
          </Step>

          <Step
            index={3}
            title="Language and voice"
            open={step === 3}
            done={furthest > 3}
            summary={summaries[3]}
            onEdit={edit}
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Select label="Client language" options={LANGUAGE_OPTIONS} value={form.language} onChange={set("language")} />
              <Select label="Your language" options={LANGUAGE_OPTIONS} value={form.ownLanguage} onChange={set("ownLanguage")} />
              <Select label="Voice" options={VOICE_OPTIONS} value={form.voiceId} onChange={set("voiceId")} />
              <Select label="Tone" options={TONE_OPTIONS} value={form.tone} onChange={set("tone")} />
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-sm font-medium">Speed: {Number(form.speed).toFixed(2)}×</span>
                <input
                  type="range"
                  min={MIN_SPEED}
                  max={MAX_SPEED}
                  step="0.05"
                  value={form.speed}
                  onChange={set("speed")}
                  className="min-h-touch"
                />
              </label>
            </div>
            <StepFooter onNext={() => next(3)} />
          </Step>

          <Step
            index={4}
            title="Create the message"
            open={step === CREATE_STEP}
            done={furthest > 4 && !!preview}
            summary={summaries[4]}
            onEdit={edit}
            last
          >
            <p className="text-sm text-fg-muted">
              Zapy writes it in {languageLabel(form.language)}
              {form.ownLanguage !== form.language && <>, with a copy in {languageLabel(form.ownLanguage)} for you</>}, and
              ElevenLabs reads it aloud. Nothing is sent yet.
            </p>
            {error && <Alert tone="error">{error}</Alert>}
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={generate} loading={loading} disabled={!form.reason || !!problem}>
                {loading ? "Generating..." : "Generate preview"}
              </Button>
              {(!form.reason || problem) && (
                <p className="text-sm text-danger">{!form.reason ? "Pick a reason first (step 2)." : `${problem} (step 3)`}</p>
              )}
            </div>
          </Step>
        </ol>
      </GlassCard>

      {preview && (
        <GlassCard as="section" aria-labelledby="final-title" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="final-title" className="text-xl font-semibold">
              Your message to {form.clientName}
            </h2>
            {demo ? (
              <Badge tone="warning">Demo: text only</Badge>
            ) : preview.mode === "simulated" ? (
              <Badge tone="warning">
                {preview.simulatedReason === "production"
                  ? "Browser voice: live ElevenLabs audio is off online for now"
                  : preview.simulatedReason === "demo"
                    ? "Browser voice: sign in for the ElevenLabs voice"
                    : preview.simulatedReason === "error"
                      ? "Browser voice: ElevenLabs did not answer"
                      : "Browser voice: no ElevenLabs key"}
              </Badge>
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
            <p className="text-lg italic">“{preview.text}”</p>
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
          {!demo && !preview.audioBase64 && canUseBrowserVoice() && (
            <div>
              <Button
                variant="secondary"
                onClick={() => {
                  if (speaking) {
                    stopBrowserVoice();
                    setSpeaking(false);
                    return;
                  }
                  setSpeaking(true);
                  speakWithBrowser(preview.text, form.language, Number(form.speed), () => setSpeaking(false));
                }}
              >
                {speaking ? "■ Stop" : "▶ Listen with browser voice"}
              </Button>
            </div>
          )}
          {demo ? (
            <Alert tone="info" title="Log in to use the voice">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p>The demo shows the written message. It plays no audio and sends nothing.</p>
                <ButtonLink href="/login">Log in</ButtonLink>
              </div>
            </Alert>
          ) : (
            <>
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
            </>
          )}
        </GlassCard>
      )}
    </>
  );
}

/**
 * One step of the guide. The open step shows its fields; a finished step folds into
 * one line with what you chose and an Edit button. The fold is animated with grid rows.
 */
function Step({
  index,
  title,
  open,
  done,
  summary,
  onEdit,
  last = false,
  children,
}: {
  index: number;
  title: string;
  open: boolean;
  done: boolean;
  summary: string;
  onEdit: (index: number) => void;
  last?: boolean;
  children: ReactNode;
}) {
  const titleId = `step-${index}-title`;
  return (
    <li aria-current={open ? "step" : undefined} className="relative flex gap-3">
      {/* The number, and the line down to the next step. */}
      <div className="flex flex-col items-center">
        <span
          aria-hidden="true"
          className={cx(
            "grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold transition",
            done && !open
              ? "bg-linear-to-br from-brand-from to-brand-to text-[#07070c] shadow-[inset_0_1px_0_rgb(255_255_255/0.6)]"
              : open
                ? "glass-raised border border-accent text-fg"
                : "border-2 border-dashed border-control-line text-fg-muted",
          )}
        >
          {done && !open ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="size-4">
              <path d="M5 12l5 5 9-10" />
            </svg>
          ) : (
            index + 1
          )}
        </span>
        {!last && <span aria-hidden="true" className="my-1 w-0.5 flex-1 rounded-full bg-line" />}
      </div>

      <div className={cx("flex min-w-0 flex-1 flex-col", !last && "pb-3")}>
        <div className="flex min-h-8 items-center gap-3">
          <h2 id={titleId} className={cx("text-sm font-semibold", !open && !done && "text-fg-muted")}>
            {title}
            {done && !open && <span className="sr-only"> (done)</span>}
          </h2>
          {done && !open && (
            <>
              <span className="min-w-0 flex-1 truncate text-sm text-fg-muted">{summary}</span>
              <button
                type="button"
                onClick={() => onEdit(index)}
                aria-describedby={titleId}
                className="min-h-touch shrink-0 rounded-button px-3 text-sm font-semibold text-accent hover:bg-hover"
              >
                Edit
              </button>
            </>
          )}
        </div>
        <div
          className={cx(
            "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
            open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          {/* `inert` keeps the folded fields out of the tab order and away from screen readers. */}
          <div inert={!open} className="min-h-0 overflow-hidden">
            <div className="flex flex-col gap-3 px-1 pt-2 pb-1">{children}</div>
          </div>
        </div>
      </div>
    </li>
  );
}

function StepFooter({ onNext, disabledReason = null }: { onNext: () => void; disabledReason?: string | null }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="md" onClick={onNext} disabled={!!disabledReason}>
        Continue
      </Button>
      {disabledReason && <p className="text-sm text-danger">{disabledReason}</p>}
    </div>
  );
}
