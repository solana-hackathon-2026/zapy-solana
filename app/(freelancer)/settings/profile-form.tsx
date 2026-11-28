"use client";

import { useState, type FormEvent } from "react";
import { Alert, Button, GlassCard, TextField } from "@/components/ui";
import { MAX_NAME_LENGTH, parseDisplayName } from "@/lib/settings/profile";
import { parseTaxPercent } from "@/lib/wallets/link";

type Save = (input: unknown) => Promise<{ ok: boolean }>;
type Props = { displayName: string; taxPercent: number; saveName: Save; saveTaxPercent: Save };

export function ProfileForm({ displayName, taxPercent, saveName, saveTaxPercent }: Props) {
  const [name, setName] = useState(displayName);
  const [percent, setPercent] = useState(String(taxPercent));
  const [errors, setErrors] = useState<{ name?: string; percent?: string }>({});
  const [outcome, setOutcome] = useState<"saved" | "failed" | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const newName = parseDisplayName(name);
    const newPercent = /^\d+$/.test(percent.trim()) ? parseTaxPercent(Number(percent)) : null;
    setOutcome(null);
    setErrors({
      name: newName === null ? `Enter a name of up to ${MAX_NAME_LENGTH} characters.` : undefined,
      percent: newPercent === null ? "Enter a whole number from 0 to 100." : undefined,
    });
    if (newName === null || newPercent === null) return;

    setSaving(true);
    try {
      const results = [await saveName(newName), await saveTaxPercent(newPercent)];
      setOutcome(results.every((result) => result.ok) ? "saved" : "failed");
    } catch {
      setOutcome("failed");
    }
    setSaving(false);
  }

  return (
    <GlassCard as="section" aria-label="Profile">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Profile</h2>
        <TextField
          label="Name"
          autoComplete="name"
          value={name}
          error={errors.name}
          onChange={(event) => setName(event.target.value)}
        />
        <TextField
          label="Tax share"
          suffix="%"
          inputMode="numeric"
          hint="Set aside from each new payment."
          value={percent}
          error={errors.percent}
          onChange={(event) => setPercent(event.target.value)}
        />
        <Button type="submit" loading={saving} className="self-start">
          Save changes
        </Button>
        {outcome === "saved" && <Alert tone="success">Changes saved.</Alert>}
        {outcome === "failed" && <Alert tone="error">The changes could not be saved. Try again.</Alert>}
      </form>
    </GlassCard>
  );
}
