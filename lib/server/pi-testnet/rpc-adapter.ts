/**
 * Phase 2 — Pi Testnet RPC adapter.
 *
 * Server-only. This adapter is deliberately separate from the Pi Platform API
 * (lib/server/payments/pi-api.ts), which handles developer approval/completion.
 * No Mainnet URL, credential, or contract address is accepted here.
 */
import "server-only"

const TESTNET_RPC_ORIGIN = "https://rpc.testnet.minepi.com"
const TESTNET_PASSPHRASE = "Pi Testnet"
const REQUEST_TIMEOUT_MS = 12_000

type RpcEnvelope<T> = { jsonrpc?: string; id?: number | string; result?: T; error?: { code?: number; message?: string } }
type RpcNetwork = { passphrase?: string; protocolVersion?: number; friendbotUrl?: string }
type RpcHealth = { status?: string; latestLedger?: number; oldestLedger?: number }
export type RpcTransaction = {
  status?: "SUCCESS" | "FAILED" | "NOT_FOUND" | string
  ledger?: number
  createdAt?: string
  applicationOrder?: number
  feeBump?: boolean
  txHash?: string
  [key: string]: unknown
}
export type TestnetReadiness = {
  ok: boolean
  network: "Pi Testnet"
  rpcOrigin: string
  passphraseVerified: boolean
  health?: RpcHealth
  protocolVersion?: number
  error?: string
}

function rpcUrl(): string {
  const configured = (process.env.PI_TESTNET_RPC_URL || TESTNET_RPC_ORIGIN).trim()
  let parsed: URL
  try { parsed = new URL(configured) } catch { throw new Error("PI_TESTNET_RPC_URL_INVALID") }
  if (parsed.protocol !== "https:" || parsed.hostname !== "rpc.testnet.minepi.com" || parsed.port || parsed.username || parsed.password || parsed.pathname !== "/" || parsed.search || parsed.hash) {
    throw new Error("PI_TESTNET_RPC_NETWORK_MISMATCH")
  }
  return TESTNET_RPC_ORIGIN
}

async function callRpc<T>(method: string, params: Record<string, unknown> = {}): Promise<T> {
  if (!/^[A-Za-z][A-Za-z0-9]*$/.test(method)) throw new Error("RPC_METHOD_INVALID")
  const response = await fetch(rpcUrl(), {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`PI_TESTNET_RPC_HTTP_${response.status}`)
  const payload = await response.json() as RpcEnvelope<T>
  if (payload.error) throw new Error(`PI_TESTNET_RPC_${payload.error.code ?? "ERROR"}: ${String(payload.error.message || "request failed").slice(0, 160)}`)
  if (!("result" in payload)) throw new Error("PI_TESTNET_RPC_EMPTY_RESULT")
  return payload.result as T
}

/** Verify both the advertised network identity and RPC health before reads. */
export async function inspectPiTestnet(): Promise<TestnetReadiness> {
  try {
    const [network, health] = await Promise.all([
      callRpc<RpcNetwork>("getNetwork"),
      callRpc<RpcHealth>("getHealth"),
    ])
    const passphraseVerified = network?.passphrase === TESTNET_PASSPHRASE
    if (!passphraseVerified) {
      return { ok: false, network: "Pi Testnet", rpcOrigin: TESTNET_RPC_ORIGIN, passphraseVerified: false, health, error: "PI_TESTNET_PASSPHRASE_MISMATCH" }
    }
    if (health?.status && health.status.toLowerCase() !== "healthy") {
      return { ok: false, network: "Pi Testnet", rpcOrigin: TESTNET_RPC_ORIGIN, passphraseVerified: true, health, protocolVersion: network.protocolVersion, error: "PI_TESTNET_RPC_UNHEALTHY" }
    }
    return { ok: true, network: "Pi Testnet", rpcOrigin: TESTNET_RPC_ORIGIN, passphraseVerified: true, health, protocolVersion: network.protocolVersion }
  } catch (error) {
    return { ok: false, network: "Pi Testnet", rpcOrigin: TESTNET_RPC_ORIGIN, passphraseVerified: false, error: error instanceof Error ? error.message : "PI_TESTNET_RPC_FAILED" }
  }
}

/** Read a transaction only after the network identity has been pinned. */
export async function getPiTestnetTransaction(txHash: string): Promise<RpcTransaction> {
  const hash = String(txHash || "").trim()
  if (!/^[a-fA-F0-9]{64}$/.test(hash)) throw new Error("PI_TX_HASH_INVALID")
  const readiness = await inspectPiTestnet()
  if (!readiness.ok || !readiness.passphraseVerified) throw new Error(readiness.error || "PI_TESTNET_NOT_READY")
  return callRpc<RpcTransaction>("getTransaction", { hash })
}

/** A successful chain lookup is necessary but not sufficient for business settlement. */
export function isSuccessfulPiTestnetTransaction(tx: RpcTransaction, expectedHash: string): boolean {
  return tx.status === "SUCCESS" && typeof tx.txHash === "string" && tx.txHash.toLowerCase() === expectedHash.toLowerCase()
}
