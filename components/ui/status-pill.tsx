import { invoiceStatusStyles, type InvoiceStatus } from "@/lib/ui/invoice-status";
import { Badge, type BadgeProps } from "./badge";

export type StatusPillProps = Omit<BadgeProps, "tone" | "children"> & { status: InvoiceStatus };

export function StatusPill({ status, ...props }: StatusPillProps) {
  const { label, tone } = invoiceStatusStyles[status];
  return (
    <Badge tone={tone} {...props}>
      {label}
    </Badge>
  );
}
