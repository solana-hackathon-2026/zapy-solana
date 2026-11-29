export type AuthReply = { code?: string; retryAfter?: number; attemptsLeft?: number };

const messages: Record<string, string> = {
  INVALID_PHONE: "Enter a valid mobile number, such as 600 000 000.",
  COUNTRY_NOT_SUPPORTED: "Codes cannot be sent to numbers from this country yet.",
  SEND_FAILED: "The code could not be sent. Try again in a few minutes.",
  CODE_ALREADY_SENT: "A code was already sent to this number. Enter it below.",
  INVALID_CODE: "Enter the digits of the code.",
  CODE_EXPIRED: "This code is no longer valid. Request a new one.",
  TOO_MANY_ATTEMPTS: "Too many wrong codes. Request a new one.",
  CHECK_FAILED: "The code could not be checked. Try again.",
  SIGN_IN_FAILED: "The sign-in did not finish. Request a new code.",
  SIMULATED_NOT_ALLOWED:
    "The local test code cannot open an account created with a real text message.",
  UNAVAILABLE: "Sign-in is not available right now.",
};

function waitText(seconds: number): string {
  if (seconds < 90) return `${seconds} seconds`;
  if (seconds < 5400) return `${Math.ceil(seconds / 60)} minutes`;
  return `${Math.ceil(seconds / 3600)} hours`;
}

/** The text shown for a reply of the auth routes. */
export function authMessage({ code, retryAfter, attemptsLeft }: AuthReply): string {
  if (code === "TOO_MANY_REQUESTS") {
    const wait = retryAfter ? ` Try again in ${waitText(retryAfter)}.` : " Try again later.";
    return `Too many code requests.${wait}`;
  }
  if (code === "WRONG_CODE") {
    const left = attemptsLeft === 1 ? "1 attempt" : `${attemptsLeft} attempts`;
    return `Wrong code. You have ${left} left.`;
  }
  return messages[code ?? ""] ?? "Something went wrong. Try again.";
}
