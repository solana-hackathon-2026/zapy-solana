import "server-only";
import { integrationMode } from "../integration";

// Single entry point for reminder voice notes.
// Only simulated behaviour may exist until the live calls are implemented.
export const mode = () => integrationMode("ELEVENLABS_API_KEY");
