// Light or dark. The choice is kept in this browser; without one the system setting wins.
// The result is written to <html data-theme>, which styles/tokens.css reads.

export type Theme = "dark" | "light";

export const THEME_KEY = "zapy:theme";
export const LIGHT_QUERY = "(prefers-color-scheme: light)";

export function resolveTheme(stored: string | null, systemIsLight: boolean): Theme {
  if (stored === "dark" || stored === "light") return stored;
  return systemIsLight ? "light" : "dark";
}

/**
 * Runs in <head> before the first paint, so the page never flashes the other theme.
 * It repeats `resolveTheme` because it cannot import anything.
 */
export const themeScript = `(function(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}if(t!=="dark"&&t!=="light")t=matchMedia("${LIGHT_QUERY}").matches?"light":"dark";document.documentElement.dataset.theme=t})()`;

// Falls back to memory when storage is blocked.
let memory: string | null = null;

export function storedTheme(): string | null {
  try {
    return localStorage.getItem(THEME_KEY) ?? memory;
  } catch {
    return memory;
  }
}

export function applyTheme() {
  document.documentElement.dataset.theme = resolveTheme(storedTheme(), matchMedia(LIGHT_QUERY).matches);
}

export function chooseTheme(theme: Theme) {
  memory = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
  applyTheme();
}
