// Illustrations of the three "Tax set aside" cards. Amounts are those of the demo invoice.
import { Canvas, Mark } from "./shared";

/** A wallet seen from the front, with its clasp. */
function Wallet({ x, y, label, value, tax = false }: { x: number; y: number; label: string; value: string; tax?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="122" height="98" rx="18" className="fill-bg" />
      <rect x="86" y="14" width="36" height="26" rx="9" className={tax ? "fill-tax" : "fill-accent"} />
      <circle cx="98" cy="27" r="4" className="fill-bg" />
      <text x="14" y="64" fontSize="11" className="fill-fg-muted">
        {label}
      </text>
      <text x="14" y="84" fontSize="18" fontWeight="700" className={tax ? "fill-tax" : "fill-fg"}>
        {value}
      </text>
    </g>
  );
}

export function SplitArt() {
  return (
    <Canvas>
      {/* One payment at the top... */}
      <rect x="78" y="14" width="144" height="86" rx="20" className="fill-bg" />
      <Mark id="art-split-mark" x={134} y={24} size={32} />
      <text x="150" y="82" textAnchor="middle" fontSize="18" fontWeight="700" className="fill-fg">
        1.10 USDC
      </text>
      {/* ...that forks into two wallets. */}
      <path
        d="M150 104v34c0 24-83 14-83 52M150 138c0 24 83 14 83 52"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="1 12"
        stroke="currentColor"
      />
      <Wallet x={6} y={196} label="Your wallet" value="0.88" />
      <Wallet x={172} y={196} label="Tax wallet" value="0.22" tax />
    </Canvas>
  );
}

// The ring is a circle drawn as two dashes: 80% for you, 20% for taxes.
const RADIUS = 86;
const LENGTH = 2 * Math.PI * RADIUS;

export function ShareArt() {
  return (
    <Canvas>
      <circle cx="150" cy="132" r="124" className="fill-bg" />
      <g transform="rotate(-90 150 132)" fill="none" strokeWidth="30">
        <circle cx="150" cy="132" r={RADIUS} strokeDasharray={`${LENGTH * 0.8 - 4} ${LENGTH}`} className="stroke-accent" />
        <circle
          cx="150"
          cy="132"
          r={RADIUS}
          strokeDasharray={`${LENGTH * 0.2 - 4} ${LENGTH}`}
          strokeDashoffset={-LENGTH * 0.8}
          className="stroke-tax"
        />
      </g>
      <text x="150" y="136" textAnchor="middle" fontSize="38" fontWeight="700" className="fill-tax">
        20%
      </text>
      <text x="150" y="156" textAnchor="middle" fontSize="12" className="fill-fg-muted">
        for taxes
      </text>
      <rect x="46" y="272" width="208" height="40" rx="20" className="fill-bg" />
      <text x="150" y="297" textAnchor="middle" fontSize="13" fontWeight="700" className="fill-fg">
        80% yours · 20% set aside
      </text>
    </Canvas>
  );
}

/** One of the two possible outcomes: both transfers happen, or none does. */
function Outcome({ y, ok }: { y: number; ok: boolean }) {
  return (
    <g transform={`translate(20 ${y})`}>
      <rect width="260" height="112" rx="22" className="fill-bg" />
      <text x="20" y="30" fontSize="13" fontWeight="700" className="fill-fg">
        {ok ? "Both transfers arrive" : "Or nothing moves"}
      </text>
      {["Your wallet", "Tax wallet"].map((label, i) => (
        <g key={label} transform={`translate(20 ${46 + i * 30})`}>
          <circle cx="10" cy="10" r="10" className={ok ? "fill-success" : "fill-danger"} />
          <path
            d={ok ? "M5 10.5l3.5 3.5 6.5-7" : "M6 6l8 8M14 6l-8 8"}
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-bg"
          />
          <text x="30" y="14" fontSize="12" className="fill-fg">
            {label}
          </text>
          <text x="220" y="14" textAnchor="end" fontSize="12" fontWeight="700" className="fill-fg-muted">
            {ok ? ["+0.88", "+0.22"][i] : "0.00"}
          </text>
        </g>
      ))}
    </g>
  );
}

export function AtomicArt() {
  return (
    <Canvas>
      <Outcome y={22} ok />
      <Outcome y={186} ok={false} />
      <circle cx="150" cy="160" r="20" className="fill-bg" />
      <text x="150" y="164" textAnchor="middle" fontSize="11" fontWeight="700" className="fill-fg">
        OR
      </text>
    </Canvas>
  );
}
