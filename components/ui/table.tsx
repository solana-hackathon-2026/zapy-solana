import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import { cx } from "@/lib/ui/cx";

export type TableColumn<Row> = {
  key: string;
  header: string;
  render: (row: Row) => ReactNode;
  /** "end" for amounts. */
  align?: "start" | "end";
  /** Leaves secondary columns out of narrow screens. */
  hideOnMobile?: boolean;
};

export type TableProps<Row> = Omit<ComponentPropsWithRef<"table">, "children"> & {
  /** Names the table for screen readers; visually hidden. */
  caption: string;
  /** The first column is used as the row header. */
  columns: TableColumn<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
};

function cellStyles<Row>({ align, hideOnMobile }: TableColumn<Row>) {
  return cx(
    "px-2 py-3 first:pl-4 last:pr-4",
    align === "end" ? "text-right" : "text-left",
    hideOnMobile && "hidden md:table-cell",
  );
}

export function Table<Row>({ caption, columns, rows, rowKey, className, ...props }: TableProps<Row>) {
  const captionId = useId();
  return (
    // Focusable so keyboard users can scroll it sideways.
    <div role="region" aria-labelledby={captionId} tabIndex={0} className="glass relative overflow-x-auto rounded-card">
      <table className={cx("w-full border-collapse text-sm", className)} {...props}>
        <caption id={captionId} className="sr-only">
          {caption}
        </caption>
        <thead className="text-xs text-fg-muted">
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={cx(cellStyles(column), "font-semibold")}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-t border-line">
              {columns.map((column, index) => {
                const Cell = index === 0 ? "th" : "td";
                return (
                  <Cell
                    key={column.key}
                    scope={index === 0 ? "row" : undefined}
                    className={cx(cellStyles(column), "font-normal")}
                  >
                    {column.render(row)}
                  </Cell>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
