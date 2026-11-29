// Checks the Vonage credentials in .env.local. It asks about a verification that does not
// exist, so no message is sent. It never prints the key or a token.
// Run with: npm run check:vonage (Node 22.18 or later, which runs the imported .ts files).
import { createPublicKey, generateKeyPairSync, randomUUID } from "node:crypto";
import { readConfig } from "../lib/vonage/config.ts";
import { createToken } from "../lib/vonage/jwt.ts";

const config = readConfig(process.env);
if (config.mode !== "live") {
  console.error(config.problem ?? "Set VONAGE_APPLICATION_ID and VONAGE_PRIVATE_KEY_BASE64.");
  process.exit(1);
}

async function askAboutMissingRequest(privateKey) {
  const response = await fetch(`https://api.nexmo.com/v2/verify/${randomUUID()}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${createToken(config.applicationId, privateKey)}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ code: "0000" }),
    signal: AbortSignal.timeout(10_000),
  });
  return response.status;
}

// Control: a throwaway key must be rejected, or the real answer proves nothing.
const wrongKey = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
const control = await askAboutMissingRequest(wrongKey);
const real = await askAboutMissingRequest(config.privateKey);
console.log(`Throwaway key: HTTP ${control}. Your key: HTTP ${real}.`);

if (control === 401 && real === 404) {
  console.log("Credentials accepted. No message was sent.");
} else if (real === 401) {
  console.error(
    "Vonage rejected the credentials. Check that the Application ID and the key belong to the " +
      "same application and that it was saved after generating the key.",
  );
  const { length } = config.applicationId;
  console.error(
    `Application ID in use: ${length} characters (expected 36), ends in ` +
      `${config.applicationId.slice(-4)}.`,
  );
  // The public half is safe to show. The dashboard must hold this same one.
  console.error("Public key that matches your private key:");
  console.error(createPublicKey(config.privateKey).export({ type: "spki", format: "pem" }));
  process.exit(1);
} else {
  console.error("Inconclusive answer. The credentials are not confirmed.");
  process.exit(1);
}
