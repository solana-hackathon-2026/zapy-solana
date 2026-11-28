// The signed-in freelancer shown in the panel until login exists. Change it here for a demo.
export const DEMO_USER = { name: "Michella W.", role: "Freelancer" } as const;

/** "Michella W." -> "MW". At most two letters, from the first and last word. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}
