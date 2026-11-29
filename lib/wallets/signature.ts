import { getBase64Encoder, getPublicKeyFromAddress, isAddress, verifySignature, type SignatureBytes } from "@solana/kit";

/**
 * True when `signature` (base64, 64 bytes) is the wallet's signature of the UTF-8 message.
 * Anything malformed, or an address that has no private key, is simply false.
 */
export async function isSignedBy(wallet: string, message: string, signature: string): Promise<boolean> {
  if (!isAddress(wallet) || !/^[A-Za-z0-9+/]{86}==$/.test(signature)) return false;
  try {
    const bytes = getBase64Encoder().encode(signature) as SignatureBytes;
    return await verifySignature(await getPublicKeyFromAddress(wallet), bytes, new TextEncoder().encode(message));
  } catch {
    return false;
  }
}
