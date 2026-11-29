// Illustrations of the three "Get paid" cards. Drawn in SVG with the design tokens, so they stay
// sharp at every card size and follow the light and dark themes. Decorative: each card has a label.
import { Canvas, Mark, Phone } from "./shared";

// A QR-like pattern. It is a drawing, not a code anyone can scan.
const CELL = 8;
const MODULES = Array.from({ length: 15 * 15 }, (_, i) => ({ col: i % 15, row: Math.floor(i / 15) })).filter(
  ({ col, row }) => {
    const inFinder = (col < 5 && row < 5) || (col > 9 && row < 5) || (col < 5 && row > 9);
    const inMiddle = col > 4 && col < 10 && row > 4 && row < 10;
    return !inFinder && !inMiddle && (col * 7 + row * 11 + col * row) % 5 < 3;
  },
);

function Finder({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x + 2.5} y={y + 2.5} width="31" height="31" rx="8" fill="none" strokeWidth="5" className="stroke-fg" />
      <rect x={x + 11} y={y + 11} width="14" height="14" rx="4" className="fill-fg" />
    </g>
  );
}

export function ScanArt() {
  return (
    <Canvas>
      <Phone>
        <g transform="translate(90 78)">
          {MODULES.map(({ col, row }) => (
            <rect key={`${col}-${row}`} x={col * CELL + 1} y={row * CELL + 1} width="6.5" height="6.5" rx="2" className="fill-fg" />
          ))}
          <Finder x={0} y={0} />
          <Finder x={84} y={0} />
          <Finder x={0} y={84} />
          <Mark id="art-scan-mark" x={43} y={43} size={34} />
        </g>
        {/* Scan corners and a line that sweeps over the code. */}
        <path
          d="M82 92V70h22M218 92V70h-22M82 184v22h22M218 184v22h-22"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          className="stroke-accent"
        />
        <rect x="84" y="136" width="132" height="3" rx="1.5" className="animate-pulse fill-accent" />
        <text x="150" y="244" textAnchor="middle" fontSize="20" fontWeight="700" className="fill-fg">
          1.10 USDC
        </text>
        <text x="150" y="264" textAnchor="middle" fontSize="11" className="fill-fg-muted">
          Zapy demo invoice
        </text>
      </Phone>
    </Canvas>
  );
}

function Row({ y, label, value, tax = false }: { y: number; label: string; value: string; tax?: boolean }) {
  return (
    <g fontSize="11" className={tax ? "fill-tax" : "fill-fg"}>
      <text x="86" y={y}>
        {label}
      </text>
      <text x="214" y={y} textAnchor="end" fontWeight="700">
        {value}
      </text>
    </g>
  );
}

export function SignArt() {
  return (
    <Canvas>
      <Phone>
        <Mark id="art-sign-mark" x={128} y={52} size={44} />
        <text x="150" y="124" textAnchor="middle" fontSize="12" className="fill-fg-muted">
          Approve payment
        </text>
        <text x="150" y="152" textAnchor="middle" fontSize="24" fontWeight="700" className="fill-fg">
          1.10 USDC
        </text>
        <line x1="86" x2="214" y1="168" y2="168" className="stroke-line" />
        <Row y={188} label="Freelancer" value="0.88" />
        <Row y={208} label="Tax wallet" value="0.22" tax />
        {/* One signature. */}
        <path
          d="M104 236c10-16 17-16 17-5s6 11 14-1 13-11 12 0 8 9 17-2 12-6 14 0 9 4 18-2"
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="stroke-accent"
        />
        <rect x="86" y="252" width="128" height="34" rx="17" className="fill-fg" />
        <text x="150" y="274" textAnchor="middle" fontSize="13" fontWeight="700" className="fill-bg">
          Approve
        </text>
      </Phone>
    </Canvas>
  );
}

export function VerifiedArt() {
  return (
    <Canvas>
      {/* The receipt, with the check badge on its top edge. */}
      <rect x="34" y="66" width="232" height="222" rx="24" className="fill-bg" />
      <circle cx="150" cy="66" r="40" className="fill-success" />
      <path d="M132 67l13 13 25-27" fill="none" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" className="stroke-bg" />
      <text x="150" y="140" textAnchor="middle" fontSize="28" fontWeight="700" className="fill-fg">
        Paid
      </text>
      <text x="150" y="160" textAnchor="middle" fontSize="12" className="fill-fg-muted">
        Solana devnet
      </text>
      <line x1="56" x2="244" y1="178" y2="178" strokeDasharray="4 5" className="stroke-control-line" />
      <g fontSize="12">
        {[
          { y: 204, label: "To the freelancer", value: "0.88 USDC", style: "fill-fg" },
          { y: 228, label: "To the tax wallet", value: "0.22 USDC", style: "fill-tax" },
          { y: 252, label: "Memo", value: "zapy:demo", style: "fill-fg" },
        ].map(({ y, label, value, style }) => (
          <g key={label} className={style}>
            <text x="56" y={y}>
              {label}
            </text>
            <text x="244" y={y} textAnchor="end" fontWeight="700">
              {value}
            </text>
          </g>
        ))}
      </g>
      <Mark id="art-verified-mark" x={136} y={266} size={28} />
    </Canvas>
  );
}
