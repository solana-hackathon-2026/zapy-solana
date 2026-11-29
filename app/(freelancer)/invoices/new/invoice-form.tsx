"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Button, ButtonLink, EmptyState, GlassCard, Select, TextField } from "@/components/ui";
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_NUMBER_LENGTH,
  validateInvoice,
  type InvoiceFormErrors,
  type InvoiceFormValues,
} from "@/lib/invoices/form";
import { todayIso } from "@/lib/invoices/format";
import type { ClientOption } from "@/lib/invoices/types";
import type { CreateInvoiceResult } from "../actions";

const EMPTY: InvoiceFormValues = { clientId: "", number: "", description: "", amount: "", dueDate: "" };

type Props = {
  clients: ClientOption[];
  usedNumbers: string[];
  create: (input: unknown) => Promise<CreateInvoiceResult>;
  /** The saved invoice's id is appended to open its detail. */
  detailPrefix: string;
  newClientHref: string;
};

export function InvoiceForm({ clients, usedNumbers, create, detailPrefix, newClientHref }: Props) {
  const router = useRouter();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<InvoiceFormErrors>({});
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  if (clients.length === 0) {
    return (
      <EmptyState
        title="Add a client first"
        description="An invoice is always made out to a client."
        action={<ButtonLink href={newClientHref}>New client</ButtonLink>}
      />
    );
  }

  /** Name, value, change handler and error of one field. */
  const field = (name: keyof InvoiceFormValues) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) => {
      setValues((current) => ({ ...current, [name]: event.target.value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });

  /** Shows each field's message and focuses the first one, in the order of the form. */
  function showErrors(found: InvoiceFormErrors, form: HTMLFormElement) {
    setErrors(found);
    const first = (Object.keys(EMPTY) as (keyof InvoiceFormValues)[]).find((name) => found[name]);
    const control = first && form.elements.namedItem(first);
    if (control instanceof HTMLElement) control.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setFailed(false);
    const checked = validateInvoice(values, { today: todayIso(), usedNumbers });
    if (!checked.ok) return showErrors(checked.errors, form);
    setErrors({});
    setSaving(true);
    try {
      // The server validates again and is the one that knows about repeated numbers.
      const result = await create(values);
      if (result.ok) {
        // Stays busy until the next page replaces the form, so it cannot be sent twice.
        router.push(`${detailPrefix}${result.invoice.id}`);
        return;
      }
      if (result.code === "INVALID_INPUT") showErrors(result.errors, form);
      else setFailed(true);
    } catch {
      setFailed(true);
    }
    setSaving(false);
  }

  return (
    <GlassCard>
      <form noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Client"
          placeholder="Choose a client"
          options={clients.map((client) => ({ value: client.id, label: client.name }))}
          {...field("clientId")}
        />
        <TextField label="Invoice number" maxLength={MAX_NUMBER_LENGTH} autoComplete="off" {...field("number")} />
        <TextField
          label="Description"
          className="sm:col-span-2"
          maxLength={MAX_DESCRIPTION_LENGTH}
          {...field("description")}
        />
        <TextField label="Amount" suffix="EUR" inputMode="decimal" autoComplete="off" {...field("amount")} />
        <TextField label="Due date" type="date" hint="Optional." {...field("dueDate")} />

        {failed && (
          <Alert tone="error" title="The invoice could not be saved" className="sm:col-span-2">
            Check your connection and try again.
          </Alert>
        )}

        <div className="sm:col-span-2">
          <Button type="submit" size="lg" loading={saving}>
            Create invoice
          </Button>
        </div>
      </form>
    </GlassCard>
  );
}
