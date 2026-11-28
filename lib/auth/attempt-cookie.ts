import "server-only";
import { cookies } from "next/headers";
import { CODE_LIFETIME_SECONDS } from "@/lib/vonage/live";

// The browser only holds an opaque attempt id. The phone and the Vonage id stay on the server.
const NAME = "zapy_login";
const PATH = "/api/auth";

export async function setAttemptCookie(attemptId: string) {
  (await cookies()).set(NAME, attemptId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: PATH,
    maxAge: CODE_LIFETIME_SECONDS,
  });
}

export async function readAttemptCookie(): Promise<string | null> {
  const value = (await cookies()).get(NAME)?.value;
  return value && /^[0-9a-f-]{36}$/.test(value) ? value : null;
}

export async function clearAttemptCookie() {
  (await cookies()).delete({ name: NAME, path: PATH });
}
