"use client";

import { useState, type FormEvent } from "react";
import { Alert, Button, EmptyState, GlassCard, Select, TextField } from "@/components/ui";
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_NUMBER_LENGTH,
  validateInvoice,
  type InvoiceDraft,
  type InvoiceFormErrors,
  type InvoiceFormValues,
} from "@/lib/invoices/form";
import { todayIso } from "@/lib/invoices/format";
import type { ClientOption } from "@/lib/invoices/types";
import { formatAmount } from "@/lib/ui/format-amount";

const EMPTY: InvoiceFormValues = { clientId: "", number: "", description: "", amount: "", dueDate: "" };

export function InvoiceForm({ clients, usedNumbers }: { clients: ClientOption[]; usedNumbers: string[] }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<InvoiceFormErrors>({});
  const [checked, setChecked] = useState<InvoiceDraft | null>(null);

  if (clients.length === 0) {
    return <EmptyState title="Add a client first" description="An invoice is always made out to a client." />;
  }

  /** Name, value, change handler and error of one field. */
  const field = (name: keyof InvoiceFormValues) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) => {
      setValues((current) => ({ ...current, [name]: event.target.value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
      setChecked(null);
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateInvoice(values, { today: todayIso(), usedNumbers });
    if (result.ok) {
      setErrors({});
      // TODO (#8): save the invoice with a server action and open its detail page.
      setChecked(result.draft);
      return;
    }
    setErrors(result.errors);
    setChecked(null);
    const first = event.currentTarget.elements.namedItem(Object.keys(result.errors)[0]);
    if (first instanceof HTMLElement) first.focus();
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

        {checked && (
          <Alert tone="info" title="The invoice is valid, but it was not saved" className="sm:col-span-2">
            {checked.number} for {formatAmount(checked.amountEurCents, "EUR")}. Saving is not built yet.
          </Alert>
        )}

        <div className="sm:col-span-2">
          <Button type="submit" size="lg">
            Create invoice
          </Button>
        </div>
      </form>
    </GlassCard>
  );
}
