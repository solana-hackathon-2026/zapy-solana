"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Alert, Button, GlassCard, Select, TextField, type SelectOption } from "@/components/ui";
import { clientPhone, dialLabel } from "@/lib/clients/options";
import type { ClientErrors } from "@/lib/clients/schema";
import type { SaveClientResult } from "../actions";

/** In the order of the form. */
const EMPTY = {
  name: "",
  country: "ES",
  language: "en",
  legalName: "",
  vatId: "",
  address: "",
  email: "",
  phone: "",
  website: "",
};

type Name = keyof typeof EMPTY;

type Props = {
  countries: SelectOption[];
  languages: SelectOption[];
  create: (input: unknown) => Promise<SaveClientResult>;
  /** Where to go once the client is saved. */
  doneHref: string;
};

/** The server validates: this form shows the message it returns for each field. */
export function ClientForm({ countries, languages, create, doneHref }: Props) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<ClientErrors>({});
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  /** Empty until chosen: the code then follows the client's country. */
  const [chosenPhoneCountry, setPhoneCountry] = useState("");
  const phoneCountry = chosenPhoneCountry || values.country;

  /** Name, value, change handler and error of one field. */
  const field = (name: Name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) => {
      setValues((current) => ({ ...current, [name]: event.target.value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    },
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFailed(false);
    try {
      const result = await create({ ...values, phone: clientPhone(phoneCountry, values.phone) });
      if (result.ok) {
        // Stays busy until the next page replaces the form, so it cannot be sent twice.
        router.push(doneHref);
        return;
      }
      if (result.code === "INVALID_INPUT") {
        setErrors(result.errors);
        const first = (Object.keys(EMPTY) as Name[]).find((name) => result.errors[name]);
        const control = first && form.current?.elements.namedItem(first);
        if (control instanceof HTMLElement) control.focus();
      } else {
        setFailed(true);
      }
    } catch {
      setFailed(true);
    }
    setSaving(false);
  }

  return (
    <GlassCard>
      <form ref={form} noValidate onSubmit={submit} className="grid items-start gap-4 sm:grid-cols-2">
        <TextField label="Name" className="sm:col-span-2" required maxLength={120} autoComplete="off" {...field("name")} />
        <Select label="Country" options={countries} {...field("country")} />
        <Select label="Language" hint="Used for the messages to this client." options={languages} {...field("language")} />

        <h2 className="mt-2 text-lg font-semibold sm:col-span-2">Optional details</h2>
        <TextField label="Legal name" maxLength={200} autoComplete="off" {...field("legalName")} />
        <TextField label="VAT or tax ID" maxLength={30} autoComplete="off" {...field("vatId")} />
        <TextField label="Address" className="sm:col-span-2" maxLength={500} autoComplete="off" {...field("address")} />
        <TextField label="Email" type="email" maxLength={254} autoComplete="off" {...field("email")} />
        <div className="flex items-start gap-2">
          <Select
            label="Code"
            name="phoneCountry"
            className="w-32 shrink-0"
            options={countries.map(({ value }) => ({ value, label: dialLabel(value) }))}
            value={phoneCountry}
            onChange={(event) => {
              setPhoneCountry(event.target.value);
              setErrors((current) => ({ ...current, phone: undefined }));
            }}
          />
          <TextField
            label="Phone"
            type="tel"
            placeholder="600 000 000"
            className="min-w-0 flex-1"
            autoComplete="off"
            {...field("phone")}
          />
        </div>
        <TextField label="Website" inputMode="url" hint="Such as example.com." autoComplete="off" {...field("website")} />

        {failed && (
          <Alert tone="error" title="The client could not be saved" className="sm:col-span-2">
            Check your connection and try again.
          </Alert>
        )}

        <div className="sm:col-span-2">
          <Button type="submit" size="lg" loading={saving}>
            Add client
          </Button>
        </div>
      </form>
    </GlassCard>
  );
}
