// The public demo must stay harmless, and the real panel must stay protected.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { demoNavItems, navItems } from "@/components/layout/nav-items";
import { config } from "@/proxy";

/** Modules that read sessions or the database, or spend money. */
const FORBIDDEN = [
  /^lib\/auth\//,
  /^lib\/supabase\//,
  /^lib\/clients\/(data|store)\./,
  /^lib\/invoices\/(data|store)\./,
  /^lib\/dashboard\/(data|store)\./,
  /^lib\/vonage\/(index|live|verification)\./,
  /^lib\/elevenlabs\/index\./,
  /^lib\/fx\/index\./,
  /\/actions\./,
  /^app\/api\//,
];

function resolve(from: string, specifier: string): string | null {
  if (!specifier.startsWith("@/") && !specifier.startsWith(".")) return null;
  const base = specifier.startsWith("@/") ? specifier.slice(2) : join(dirname(from), specifier);
  const found = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]
    .map((end) => base + end)
    .find((path) => existsSync(path) && statSync(path).isFile());
  return found ?? null;
}

/** Every project file the demo can run: its own and everything they import, except types. */
function demoFiles() {
  const pending = readdirSync("app/demo", { recursive: true, encoding: "utf8" })
    .filter((name) => /\.tsx?$/.test(name))
    .map((name) => join("app/demo", name));
  const seen = new Set<string>();
  while (pending.length > 0) {
    const file = pending.pop()!;
    if (seen.has(file) || !/\.tsx?$/.test(file)) continue;
    seen.add(file);
    const code = readFileSync(file, "utf8");
    for (const [, kind, specifier] of code.matchAll(/(?:^|\n)(import type|import|export)\b[^;]*?["']([^"']+)["']/g)) {
      const path = kind === "import type" ? null : resolve(file, specifier);
      if (path) pending.push(path);
    }
  }
  return [...seen];
}

describe("public demo", () => {
  const files = demoFiles();

  it("follows the imports of the demo screens", () => {
    expect(files).toContain("app/(freelancer)/dashboard/home-view.tsx");
    expect(files).toContain("lib/invoices/sample.ts");
  });

  it("never reaches sessions, the database, text messages or audio", () => {
    expect(files.filter((file) => FORBIDDEN.some((pattern) => pattern.test(file)))).toEqual([]);
  });

  it("calls only the voice text preview, marked as demo, and uses no Server Action", () => {
    const calls: string[] = [];
    for (const file of files) {
      const code = readFileSync(file, "utf8");
      expect(code, file).not.toMatch(/["']use server["']/);
      for (const [, target] of code.matchAll(/\bfetch\(\s*([^,)]+)/g)) calls.push(`${file} ${target}`);
    }
    const wizard = "app/(freelancer)/reminders/page.tsx";
    expect(calls).toEqual([`${wizard} "/api/reminders/preview"`]);
    const code = readFileSync(wizard, "utf8");
    // The demo marks its request, offers no audio, and shows the login notice instead of sending.
    expect(code).toMatch(/startsWith\("\/demo"\)[\s\S]*\bdemo,\n/);
    expect(code).toContain("{!demo && !preview.audioBase64 && canUseBrowserVoice()");
    expect(code).toMatch(/\{demo \? \([\s\S]*Log in to use the voice[\s\S]*Send to client/);
  });

  it("links to no screen of the real panel", () => {
    // The shared screens must prefix their links; the sidebar and the quick actions choose by mode.
    const home = readFileSync("app/(freelancer)/dashboard/home-view.tsx", "utf8");
    expect(home).toContain('<QuickActions base={base}');
    for (const file of files.filter((name) => name.startsWith("app/demo/"))) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/href="\/(dashboard|invoices|clients|reminders|taxes|settings)/);
    }
  });

  it("keeps every menu link inside the demo", () => {
    expect(demoNavItems).toHaveLength(navItems.length);
    for (const item of demoNavItems) {
      expect(item.href).toMatch(/^\/demo\//);
      expect(existsSync(`app${item.href}/page.tsx`), item.href).toBe(true);
      for (const child of item.children ?? []) {
        expect(child.href).toMatch(/^\/demo\//);
        expect(existsSync(`app${child.href}/page.tsx`), child.href).toBe(true);
      }
    }
  });
});

describe("real panel", () => {
  it("is still behind the proxy, which leaves the demo open", () => {
    for (const { href } of navItems) expect(config.matcher).toContain(`${href}/:path*`);
    expect(config.matcher.filter((path) => path.startsWith("/demo"))).toEqual([]);
  });

  it("still requires a session in its layout", () => {
    expect(readFileSync("app/(freelancer)/layout.tsx", "utf8")).toContain("await requireFreelancer();");
  });
});
