import type { PanelUser } from "@/lib/ui/panel-user";

// The sample freelancer of the public demo. Change it here for a demo.
export const DEMO_USER = { name: "Michella W.", role: "Freelancer" } as const;

export const DEMO_PANEL_USER: PanelUser = { name: DEMO_USER.name, detail: `${DEMO_USER.role} · demo` };

/** "Michella W." -> "MW". At most two letters, from the first and last word. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}
