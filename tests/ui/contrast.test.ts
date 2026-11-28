import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// WCAG 2.2 contrast of the design tokens, composited the way the browser stacks them:
// page background, then a color blob, then the glass surface, then the text.

type Rgb = [number, number, number];
type Rgba = [number, number, number, number];

const css = readFileSync(new URL("../../styles/tokens.css", import.meta.url), "utf8");
const [darkCss, lightCss] = css.split("@theme")[0].split("@media (prefers-color-scheme: light)");

function declarations(block: string) {
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]),
  );
}

const dark = declarations(darkCss);
const themes = { dark, light: { ...dark, ...declarations(lightCss) } };

function parseColor(value: string): Rgba {
  const hex = value.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [n >> 16, (n >> 8) & 255, n & 255, 1];
  }
  const rgb = value.match(/^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), Number(rgb[4])];
  throw new Error(`Unsupported color: ${value}`);
}

function over([r, g, b, a]: Rgba, below: Rgb): Rgb {
  return [r, g, b].map((channel, i) => channel * a + below[i] * (1 - a)) as Rgb;
}

function luminance(color: Rgb) {
  const [r, g, b] = color.map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

const toneColors = ["text-secondary", "info", "success", "warning", "danger", "tax"];

describe.each(Object.entries(themes))("%s theme contrast", (_, tokens) => {
  const color = (name: string) => parseColor(tokens[name]);
  const opaque = (name: string) => over(color(name), [0, 0, 0]);

  const page = opaque("bg");
  const blobOpacity = Number(tokens["blob-opacity"]);
  // Worst cases: no blob, or the full strength of any blob.
  const backdrops = [
    page,
    ...["blob-pink", "blob-cyan", "blob-violet"].map((name) => {
      const [r, g, b] = color(name);
      return over([r, g, b, blobOpacity], page);
    }),
  ];
  // Each glass surface, plain, with its sheen, and with sheen + gloss (both brightest top-left).
  const surfaces = backdrops.flatMap((backdrop) => {
    const glass = over(color("surface"), backdrop);
    const shiny = over(color("glass-sheen"), glass);
    return [glass, shiny, over(color("glass-gloss"), shiny)];
  });
  const everywhere = [...backdrops, ...surfaces];
  const worst = (foreground: Rgb, backgrounds: Rgb[]) =>
    Math.min(...backgrounds.map((background) => contrast(foreground, background)));

  it("keeps primary and secondary text at 4.5:1 or more", () => {
    expect(worst(opaque("text"), everywhere)).toBeGreaterThanOrEqual(4.5);
    expect(worst(opaque("text-secondary"), everywhere)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(toneColors)("keeps %s text readable on glass, also inside a badge", (name) => {
    expect(worst(opaque(name), surfaces)).toBeGreaterThanOrEqual(4.5);
    const [r, g, b] = color(name);
    const badges = surfaces.map((surface) => over([r, g, b, 0.12], surface));
    expect(worst(opaque(name), badges)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps button labels at 4.5:1 or more", () => {
    expect(worst(opaque("on-accent"), [opaque("accent-from"), opaque("accent-to")])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(opaque("on-danger"), opaque("danger"))).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the focus ring and control borders at 3:1 or more", () => {
    expect(worst(opaque("accent"), everywhere)).toBeGreaterThanOrEqual(3);
    expect(worst(opaque("control-line"), surfaces)).toBeGreaterThanOrEqual(3);
  });
});
