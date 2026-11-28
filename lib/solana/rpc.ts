import "server-only";
import { createSolanaRpc } from "@solana/kit";
import { DEFAULT_RPC_URL, DEVNET_GENESIS_HASH } from "./constants";

let cached: Promise<ReturnType<typeof createSolanaRpc>> | undefined;

/** Returns an RPC client only if the endpoint really is devnet. */
export function getDevnetRpc() {
  cached ??= (async () => {
    const rpc = createSolanaRpc(process.env.SOLANA_RPC_URL || DEFAULT_RPC_URL);
    const genesis = await rpc.getGenesisHash().send();
    if (genesis !== DEVNET_GENESIS_HASH) throw new Error("RPC endpoint is not Solana devnet");
    return rpc;
  })().catch((error) => {
    cached = undefined;
    throw error;
  });
  return cached;
}
