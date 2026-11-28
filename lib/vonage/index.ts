import "server-only";
import { integrationMode } from "../integration";

// Single entry point for phone login, SIM Swap and Messages.
// Only simulated behaviour may exist until the live calls are implemented.
export const mode = () => integrationMode("VONAGE_APPLICATION_ID", "VONAGE_PRIVATE_KEY_BASE64");
