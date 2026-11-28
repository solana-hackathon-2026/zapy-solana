import "server-only";
import { integrationMode } from "../integration";

// Single entry point for client profile extraction.
// Only simulated behaviour may exist until the live calls are implemented.
export const mode = () => integrationMode("FIRECRAWL_API_KEY");
