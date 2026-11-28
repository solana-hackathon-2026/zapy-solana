import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Table } from "@/components/ui/table";
import { TextField } from "@/components/ui/text-field";

describe("TextField", () => {
  it("ties the label, suffix, hint and error to the input", () => {
    const html = renderToStaticMarkup(
      createElement(TextField, {
        id: "amount",
        label: "Amount",
        suffix: "EUR",
        hint: "Without VAT",
        error: "Required",
      }),
    );
    expect(html).toContain('<label for="amount"');
    expect(html).toContain('aria-describedby="amount-suffix amount-hint amount-error"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('id="amount-error"');
  });

  it("adds no ARIA noise when there is nothing to describe", () => {
    const html = renderToStaticMarkup(createElement(TextField, { label: "Name" }));
    expect(html).not.toContain("aria-describedby");
    expect(html).not.toContain("aria-invalid");
  });
});

describe("Select", () => {
  it("starts on the disabled placeholder", () => {
    const html = renderToStaticMarkup(
      createElement(Select, {
        label: "Country",
        placeholder: "Choose",
        options: [{ value: "ES", label: "Spain" }],
      }),
    );
    expect(html).toMatch(/<option value="" disabled="" [^>]*selected=""/);
  });
});

describe("Button", () => {
  it("is busy and disabled while loading, and keeps its label", () => {
    const html = renderToStaticMarkup(createElement(Button, { loading: true }, "Save"));
    expect(html).toContain('disabled=""');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Save");
  });
});

describe("Alert", () => {
  it("uses role alert only for errors and names the tone in text", () => {
    const error = renderToStaticMarkup(createElement(Alert, { tone: "error" }, "Failed"));
    expect(error).toContain('role="alert"');
    expect(error).toContain("Error: ");
    expect(renderToStaticMarkup(createElement(Alert, null, "Hi"))).toContain('role="status"');
  });
});

describe("Table", () => {
  it("has a caption, column headers and row headers", () => {
    type Row = { id: string };
    const html = renderToStaticMarkup(
      createElement(Table<Row>, {
        caption: "Invoices",
        rows: [{ id: "INV-001" }],
        rowKey: (row) => row.id,
        columns: [{ key: "id", header: "Number", render: (row) => row.id }],
      }),
    );
    expect(html).toContain("<caption");
    expect(html).toContain('scope="col"');
    expect(html).toContain('scope="row"');
  });
});
