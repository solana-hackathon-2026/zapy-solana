"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import { type AuthReply, authMessage } from "./messages";
import { fullPhone, prefixOptions } from "./phone";

const RESEND_SECONDS = 60;
/** After these replies the code field is useless until a new code arrives. */
const DEAD_CODE = ["CODE_EXPIRED", "TOO_MANY_ATTEMPTS", "SIGN_IN_FAILED"];

async function post(path: string, body: object): Promise<AuthReply> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return (await response.json()) as AuthReply;
  } catch {
    return {};
  }
}

/** `prefixes` are the countries a code may be sent to; the first one is preselected. */
export function LoginForm({ prefixes }: { prefixes: string[] }) {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [prefix, setPrefix] = useState(prefixes[0]);
  const [number, setNumber] = useState("");
  const phone = fullPhone(prefix, number);
  const [code, setCode] = useState("");
  const [reply, setReply] = useState<AuthReply | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function sendCode() {
    setBusy(true);
    setReply(null);
    const answer = await post("/api/auth/request-code", { phone });
    setBusy(false);
    if (answer.code === "CODE_SENT" || answer.code === "CODE_ALREADY_SENT") {
      setStep("code");
      setCode("");
      setWait(RESEND_SECONDS);
      if (answer.code === "CODE_SENT") return;
    }
    setReply(answer);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (step === "phone") return sendCode();

    setBusy(true);
    setReply(null);
    const answer = await post("/api/auth/verify-code", { code });
    if (answer.code === "SIGNED_IN") {
      router.replace("/dashboard");
      router.refresh();
      return;
    }
    setBusy(false);
    setReply(answer);
    if (DEAD_CODE.includes(answer.code ?? "")) setCode("");
  }

  function changeNumber() {
    setStep("phone");
    setReply(null);
    setCode("");
  }

  const message = reply && authMessage(reply);
  const fieldError = reply?.code === "INVALID_PHONE" || reply?.code === "WRONG_CODE";

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      {step === "phone" ? (
        <div key="phone" className="flex items-start gap-2">
          <Select
            label="Country"
            name="prefix"
            autoComplete="tel-country-code"
            className="w-28 shrink-0"
            options={prefixOptions(prefixes)}
            value={prefix}
            onChange={(event) => setPrefix(event.target.value)}
          />
          <TextField
            label="Mobile number"
            name="phone"
            type="tel"
            autoComplete="tel-national"
            placeholder="600 000 000"
            className="min-w-0 flex-1"
            value={number}
            onChange={(event) => setNumber(event.target.value)}
            error={fieldError ? (message ?? undefined) : undefined}
            required
          />
        </div>
      ) : (
        <TextField
          key="code"
          label="Code"
          hint={`Sent by text message to ${phone}. It works for 5 minutes.`}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={10}
          autoFocus
          value={code}
          onChange={(event) => setCode(event.target.value)}
          error={fieldError ? (message ?? undefined) : undefined}
          required
        />
      )}

      {message && !fieldError && <Alert tone="warning">{message}</Alert>}

      <Button type="submit" loading={busy}>
        {step === "phone" ? "Send code" : "Sign in"}
      </Button>

      {step === "code" && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="ghost" onClick={sendCode} disabled={busy || wait > 0}>
            {wait > 0 ? `Send a new code in ${wait} s` : "Send a new code"}
          </Button>
          <Button type="button" variant="ghost" onClick={changeNumber} disabled={busy}>
            Use another number
          </Button>
        </div>
      )}
    </form>
  );
}
