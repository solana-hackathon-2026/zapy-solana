// The tools and partner tracks Zapy is built on, as small muted wordmarks under the hero.
// Plain text on purpose: no third-party logo files to license or keep up to date.
const STACK = [
  { name: "Solana", note: "devnet" },
  { name: "Anchor", note: "Rust program" },
  { name: "ElevenLabs", note: "voice" },
  { name: "Vonage", note: "phone login" },
  { name: "Supabase", note: "database" },
  { name: "Next.js", note: "app" },
  { name: "Vercel", note: "hosting" },
];

export function BuiltWith() {
  return (
    <section aria-labelledby="built-with-title" className="flex flex-col items-center gap-3 px-4">
      <h2 id="built-with-title" className="text-xs font-semibold tracking-widest text-fg-muted uppercase">
        Built with
      </h2>
      <ul className="flex flex-wrap justify-center gap-x-8 gap-y-3">
        {STACK.map(({ name, note }) => (
          <li key={name} className="flex items-baseline gap-1.5 text-fg-muted opacity-80 transition-opacity hover:opacity-100">
            <span className="text-lg font-semibold tracking-tight">{name}</span>
            <span className="text-xs">{note}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
