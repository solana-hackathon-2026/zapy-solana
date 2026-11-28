import { notFound } from "next/navigation";
import { SettingsPreview } from "./preview";

/** The settings cards with sample data, to try them without signing in. Development only. */
export default function SettingsPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <SettingsPreview />;
}
