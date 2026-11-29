// Illustrations of the three "Your panel" cards. The invoices are the panel's sample data.
import { Canvas, Mark } from "./shared";

/** An app window with a title, in the page color. */
function Window({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <g>
      <rect x="12" y="20" width="276" height="282" rx="24" className="fill-bg" />
      <text x="32" y="56" fontSize="18" fontWeight="700" className="fill-fg">
        {title}
      </text>
      {children}
    </g>
  );
}

const INVOICES = [
  { number: "2026-004", client: "Placeholder GmbH", amount: "€1,200.00", status: "Sent", fill: "fill-info" },
  { number: "2026-003", client: "Sample Labs", amount: "€800.00", status: "Overdue", fill: "fill-danger" },
  { number: "2026-002", client: "Example Studio", amount: "€435.50", status: "Review", fill: "fill-warning" },
  { number: "2026-001", client: "Example Studio", amount: "€1,234.50", status: "Paid", fill: "fill-success" },
];

export function InvoiceListArt() {
  return (
    <Canvas>
      <Window title="Invoices">
        <text x="268" y="55" textAnchor="end" fontSize="10" className="fill-fg-muted">
          Sample data
        </text>
        {INVOICES.map((invoice, i) => (
          <g key={invoice.number} transform={`translate(32 ${74 + i * 54})`}>
            <line x1="0" x2="236" y1="0" y2="0" className="stroke-line" />
            <text y="22" fontSize="12" fontWeight="700" className="fill-fg">
              {invoice.number}
            </text>
            <text y="39" fontSize="10" className="fill-fg-muted">
              {invoice.client}
            </text>
            <rect x="112" y="16" width="54" height="20" rx="10" fillOpacity="0.16" className={invoice.fill} />
            <text x="139" y="30" textAnchor="middle" fontSize="10" fontWeight="700" className={invoice.fill}>
              {invoice.status}
            </text>
            <text x="236" y="30" textAnchor="end" fontSize="11" className="fill-fg">
              {invoice.amount}
            </text>
          </g>
        ))}
      </Window>
    </Canvas>
  );
}

function Input({ y, label, value, width = 236, x = 32 }: { y: number; label: string; value: string; width?: number; x?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <text fontSize="10" className="fill-fg-muted">
        {label}
      </text>
      <rect y="7" width={width} height="32" rx="10" fill="none" className="stroke-control-line" />
      <text x="12" y="28" fontSize="12" className="fill-fg">
        {value}
      </text>
    </g>
  );
}

export function NewInvoiceArt() {
  return (
    <Canvas>
      <Window title="New invoice">
        <Input y={82} label="Client" value="Example Studio" />
        <Input y={134} label="Description" value="Brand guidelines" />
        <Input y={186} label="Amount" value="1200.00 EUR" width={112} />
        <Input y={186} x={156} label="Due date" value="15 Dec 2026" width={112} />
        <rect x="32" y="244" width="236" height="38" rx="19" className="fill-fg" />
        <text x="150" y="268" textAnchor="middle" fontSize="13" fontWeight="700" className="fill-bg">
          Create invoice
        </text>
      </Window>
    </Canvas>
  );
}

// Bar heights of the sound wave.
const WAVE = [10, 18, 30, 22, 40, 52, 34, 20, 44, 60, 38, 24, 48, 30, 16, 26, 12];

export function VoiceArt() {
  return (
    <Canvas>
      <Window title="Reminder">
        <Mark id="art-voice-mark" x={238} y={36} size={28} />
        {["English", "Español", "Français"].map((language, i) => (
          <g key={language} transform={`translate(${32 + i * 80} 76)`}>
            <rect width="72" height="26" rx="13" fill="none" className={i === 1 ? "stroke-accent" : "stroke-control-line"} strokeWidth={i === 1 ? 2 : 1} />
            <text x="36" y="17" textAnchor="middle" fontSize="11" fontWeight={i === 1 ? 700 : 400} className="fill-fg">
              {language}
            </text>
          </g>
        ))}
        {WAVE.map((height, i) => (
          <rect
            key={i}
            x={34 + i * 14}
            y={160 - height / 2}
            width="7"
            height={height}
            rx="3.5"
            className={i < 9 ? "fill-accent" : "fill-control-line"}
          />
        ))}
        <circle cx="150" cy="224" r="24" className="fill-fg" />
        <path d="M143 212l20 12-20 12z" className="fill-bg" />
        <text x="150" y="276" textAnchor="middle" fontSize="11" className="fill-fg-muted">
          Listen before anything is sent
        </text>
      </Window>
    </Canvas>
  );
}
