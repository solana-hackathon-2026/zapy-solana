import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { resolveTheme, THEME_KEY, themeScript } from "@/lib/ui/theme";

const cases = [
  { stored: null, systemIsLight: false, theme: "dark" },
  { stored: null, systemIsLight: true, theme: "light" },
  { stored: "dark", systemIsLight: true, theme: "dark" },
  { stored: "light", systemIsLight: false, theme: "light" },
  { stored: "blue", systemIsLight: true, theme: "light" },
];

/** Runs the head script against a fake browser and returns the theme it sets. */
function runScript(readStorage: (key: string) => string | null, systemIsLight: boolean) {
  const dataset: { theme?: string } = {};
  runInNewContext(themeScript, {
    localStorage: { getItem: readStorage },
    matchMedia: () => ({ matches: systemIsLight }),
    document: { documentElement: { dataset } },
  });
  return dataset.theme;
}

describe("theme", () => {
  it.each(cases)("stored $stored, system light $systemIsLight: $theme", ({ stored, systemIsLight, theme }) => {
    expect(resolveTheme(stored, systemIsLight)).toBe(theme);
    expect(runScript((key) => (key === THEME_KEY ? stored : null), systemIsLight)).toBe(theme);
  });

  it("follows the system when storage is blocked", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    expect(runScript(blocked, true)).toBe("light");
  });
});
