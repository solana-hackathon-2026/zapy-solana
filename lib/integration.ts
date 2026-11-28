/** An integration runs live only when all of its variables are set. */
export type IntegrationMode = "live" | "simulated";

export function integrationMode(...names: string[]): IntegrationMode {
  return names.every((name) => Boolean(process.env[name])) ? "live" : "simulated";
}
