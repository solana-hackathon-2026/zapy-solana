"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { SmsStatus } from "@/lib/vonage/config";

// The text message status, read once on the server by the panel layout and shown in each page's title bar.
const SmsStatusContext = createContext<SmsStatus>("live");

export function SmsStatusProvider({ status, children }: { status: SmsStatus; children: ReactNode }) {
  return <SmsStatusContext.Provider value={status}>{children}</SmsStatusContext.Provider>;
}

export const useSmsStatus = () => useContext(SmsStatusContext);
